import { prisma } from '../utils/prisma.js';
import { sendEmail, sendWhatsAppMessage } from './notificationService.js';
import { formatDateString, startOfDay, endOfDay } from '../utils/date.js';
import { logAudit } from './auditService.js';
import { logAppointmentActivity } from './appointmentActivityService.js';

export const runDueReminders = async (userId) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const start = startOfDay(tomorrow);
  const end = endOfDay(tomorrow);

  const appointments = await prisma.appointment.findMany({
    where: {
      preferredDate: { gte: start, lt: end },
      status: { in: ['ACCEPTED', 'RESCHEDULED'] },
      reminderSentAt: null,
    },
  });

  const followUps = await prisma.followUp.findMany({
    where: {
      followUpDate: { gte: start, lt: end },
      status: 'PENDING',
      reminderSentAt: null,
    },
    include: {
      patient: true,
    },
  });

  let appointmentReminders = 0;
  let followUpReminders = 0;

  for (const appointment of appointments) {
    const message = `Hello ${appointment.fullName}, this is a reminder from Spine Clinic Physiotherapy for your appointment on ${formatDateString(
      appointment.preferredDate
    )} at ${appointment.preferredTime}. Reply on WhatsApp if you need any change.`;
    await sendWhatsAppMessage({ phone: appointment.phone, message });
    await sendEmail({
      to: appointment.email || '',
      subject: 'Appointment Reminder | Spine Clinic Physiotherapy',
      text: message,
      html: `<p>${message}</p>`,
    });
    await prisma.appointment.update({
      where: { id: appointment.id },
      data: { reminderSentAt: new Date() },
    });
    await logAppointmentActivity({
      appointmentId: appointment.id,
      userId,
      action: 'REMINDER_SENT',
      label: 'Reminder sent',
      message: `Appointment reminder sent for ${formatDateString(appointment.preferredDate)} at ${appointment.preferredTime}.`,
    });
    appointmentReminders += 1;
  }

  for (const followUp of followUps) {
    const phone = followUp.patient?.phone;
    const email = followUp.patient?.email || '';
    const message = `Hello ${followUp.patient.fullName}, this is a reminder for your follow-up "${followUp.title}" on ${formatDateString(
      followUp.followUpDate
    )}. Please contact Spine Clinic Physiotherapy if you need assistance.`;
    await sendWhatsAppMessage({ phone, message });
    await sendEmail({
      to: email,
      subject: 'Follow-up Reminder | Spine Clinic Physiotherapy',
      text: message,
      html: `<p>${message}</p>`,
    });
    await prisma.followUp.update({
      where: { id: followUp.id },
      data: { reminderSentAt: new Date() },
    });
    followUpReminders += 1;
  }

  await logAudit({
    userId,
    action: 'RUN_REMINDERS',
    entityType: 'SYSTEM',
    entityId: 'REMINDERS',
    details: { appointmentReminders, followUpReminders },
  });

  return { appointmentReminders, followUpReminders };
};
