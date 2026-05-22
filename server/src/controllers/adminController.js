import prismaPkg from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import {
  appointmentQuerySchema,
  followUpSchema,
  holidaySchema,
  offlineAppointmentSchema,
  patientQuerySchema,
  rejectionSchema,
  rescheduleSchema,
  slotQuerySchema,
  slotSchema,
} from '../utils/validation.js';
import { sendEmail, sendWhatsAppMessage } from '../services/notificationService.js';
import { endOfDay, formatDateString, normalizeSlotDate, startOfDay } from '../utils/date.js';
import { logAudit } from '../services/auditService.js';
import { getAvailabilityBlocksForDate, isSlotBlockedByHoliday } from '../services/holidayService.js';
import { upsertPatientFromAppointment } from '../services/patientService.js';
import { runDueReminders } from '../services/reminderService.js';
import { getClinicSettings, updateClinicSettings } from '../services/settingsService.js';
import { clinicSettingsSchema } from '../utils/validation.js';

const { AppointmentStatus } = prismaPkg;

const blockedStatuses = {
  notIn: [AppointmentStatus.REJECTED, AppointmentStatus.CANCELLED],
};

const appointmentInclude = {
  slot: true,
  patient: true,
  followUps: {
    orderBy: { followUpDate: 'asc' },
  },
};

const appointmentNotFound = (res) => res.status(404).json({ message: 'Appointment not found.' });

const getAppointmentOr404 = async (id, res) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: appointmentInclude,
  });
  if (!appointment) {
    appointmentNotFound(res);
    return null;
  }
  return appointment;
};

const getSlotWithLoad = async (slotId) => {
  if (!slotId) return null;

  return prisma.appointmentSlot.findUnique({
    where: { id: slotId },
    include: {
      appointments: {
        where: {
          status: blockedStatuses,
        },
      },
    },
  });
};

const slotIsAvailable = (slot, excludeAppointmentId) => {
  const activeCount = slot.appointments.filter((appointment) => appointment.id !== excludeAppointmentId).length;
  return activeCount < slot.capacity && slot.isActive;
};

const notifyPatient = async ({ appointment, message, subject }) => {
  const whatsapp = await sendWhatsAppMessage({ phone: appointment.phone, message });
  const email = await sendEmail({
    to: appointment.email || '',
    subject,
    text: message.replace(/\n/g, ' '),
    html: `<pre style="white-space:pre-wrap;font-family:inherit">${message}</pre>`,
  });

  return { whatsappLink: whatsapp.link, emailStatus: email.status };
};

export const getAppointments = async (req, res) => {
  const parsed = appointmentQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const { page, pageSize, status, date, search, source } = parsed.data;
  const where = {
    ...(status ? { status } : {}),
    ...(source ? { source } : {}),
    ...(date
      ? {
          preferredDate: {
            gte: startOfDay(date),
            lt: endOfDay(date),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
            { service: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [appointments, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      include: appointmentInclude,
      orderBy: [{ preferredDate: 'asc' }, { preferredTime: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.appointment.count({ where }),
  ]);

  res.json({
    appointments,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  });
};

export const getTodayAppointments = async (req, res) => {
  const start = startOfDay(new Date());
  const end = endOfDay(new Date());
  const appointments = await prisma.appointment.findMany({
    where: {
      preferredDate: {
        gte: start,
        lt: end,
      },
    },
    include: appointmentInclude,
    orderBy: { preferredTime: 'asc' },
  });

  res.json(appointments);
};

export const getPendingAppointments = async (req, res) => {
  const appointments = await prisma.appointment.findMany({
    where: { status: AppointmentStatus.PENDING },
    include: appointmentInclude,
    orderBy: { createdAt: 'desc' },
  });

  res.json(appointments);
};

export const createOfflineAppointment = async (req, res) => {
  const parsed = offlineAppointmentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  let selectedSlot = null;
  let preferredTime = parsed.data.preferredTime;

  if (parsed.data.slotId) {
    selectedSlot = await getSlotWithLoad(parsed.data.slotId);
    if (!selectedSlot || !slotIsAvailable(selectedSlot)) {
      return res.status(409).json({ message: 'Selected slot is not available.' });
    }
    preferredTime = selectedSlot.time;
  }

  if (!preferredTime) {
    return res.status(400).json({ message: 'Please choose a slot or enter a manual time for the offline patient.' });
  }

  const { allBlocks } = await getAvailabilityBlocksForDate(selectedSlot ? selectedSlot.date : parsed.data.preferredDate);
  if (preferredTime && isSlotBlockedByHoliday(allBlocks, preferredTime)) {
    return res.status(409).json({ message: 'Selected time falls within a holiday or blocked clinic time.' });
  }

  const patient = await upsertPatientFromAppointment({
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    email: parsed.data.email || null,
    age: parsed.data.age,
    notes: parsed.data.complaint || null,
  });

  const appointment = await prisma.appointment.create({
    data: {
      patientId: patient.id,
      fullName: parsed.data.fullName,
      age: parsed.data.age,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      service: parsed.data.service,
      preferredDate: selectedSlot ? selectedSlot.date : new Date(parsed.data.preferredDate),
      preferredTime: preferredTime || '',
      complaint: parsed.data.complaint || null,
      adminNote: parsed.data.adminNote || 'Added by reception/admin as offline patient.',
      source: 'OFFLINE',
      status: parsed.data.status,
      slotId: selectedSlot?.id || null,
    },
    include: appointmentInclude,
  });

  await logAudit({
    userId: req.user.id,
    action: 'CREATE_OFFLINE_APPOINTMENT',
    entityType: 'APPOINTMENT',
    entityId: appointment.id,
    details: { source: appointment.source, status: appointment.status },
  });

  res.status(201).json({ appointment });
};

export const acceptAppointment = async (req, res) => {
  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: { status: AppointmentStatus.ACCEPTED, reminderSentAt: null },
    include: appointmentInclude,
  });

  const message = `Hello ${updated.fullName},\nYour appointment at Spine Clinic Physiotherapy has been confirmed.\nDate: ${formatDateString(updated.preferredDate)}\nTime: ${updated.preferredTime}\nLocation: NH-66, Majali, Karwar.\nThank you.`;
  const notify = await notifyPatient({
    appointment: updated,
    message,
    subject: 'Appointment Confirmed | Spine Clinic Physiotherapy',
  });

  await logAudit({
    userId: req.user.id,
    action: 'ACCEPT_APPOINTMENT',
    entityType: 'APPOINTMENT',
    entityId: updated.id,
    details: { status: updated.status },
  });

  res.json({ appointment: updated, ...notify });
};

export const rejectAppointment = async (req, res) => {
  const parsed = rejectionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: { status: AppointmentStatus.REJECTED, rejectionReason: parsed.data.reason },
    include: appointmentInclude,
  });

  const message = `Hello ${updated.fullName},\nSorry, your requested appointment slot is not available.\nReason: ${parsed.data.reason}\nPlease choose another date/time.\nSpine Clinic Physiotherapy.`;
  const notify = await notifyPatient({
    appointment: updated,
    message,
    subject: 'Appointment Update | Spine Clinic Physiotherapy',
  });

  await logAudit({
    userId: req.user.id,
    action: 'REJECT_APPOINTMENT',
    entityType: 'APPOINTMENT',
    entityId: updated.id,
    details: { reason: parsed.data.reason },
  });

  res.json({ appointment: updated, ...notify });
};

export const rescheduleAppointment = async (req, res) => {
  const parsed = rescheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  let selectedSlot = null;
  if (parsed.data.slotId) {
    selectedSlot = await getSlotWithLoad(parsed.data.slotId);
    if (!selectedSlot || !slotIsAvailable(selectedSlot, appointment.id)) {
      return res.status(409).json({ message: 'Selected slot is not available for rescheduling.' });
    }
  }

  const { allBlocks: holidayBlocks } = await getAvailabilityBlocksForDate(parsed.data.rescheduledDate);
  const targetTime = selectedSlot ? selectedSlot.time : parsed.data.rescheduledTime;
  if (isSlotBlockedByHoliday(holidayBlocks, targetTime)) {
    return res.status(409).json({ message: 'Rescheduled time falls within a holiday or blocked clinic time.' });
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      status: AppointmentStatus.RESCHEDULED,
      rescheduledDate: selectedSlot ? selectedSlot.date : new Date(parsed.data.rescheduledDate),
      rescheduledTime: selectedSlot ? selectedSlot.time : parsed.data.rescheduledTime,
      preferredDate: selectedSlot ? selectedSlot.date : new Date(parsed.data.rescheduledDate),
      preferredTime: selectedSlot ? selectedSlot.time : parsed.data.rescheduledTime,
      slotId: selectedSlot?.id || appointment.slotId,
      adminNote: parsed.data.adminNote,
      reminderSentAt: null,
    },
    include: appointmentInclude,
  });

  const message = `Hello ${updated.fullName},\nYour appointment has been rescheduled.\nNew Date: ${formatDateString(
    updated.preferredDate
  )}\nNew Time: ${updated.preferredTime}\n${parsed.data.adminNote ? `Note: ${parsed.data.adminNote}\n` : ''}Please confirm your availability.\nSpine Clinic Physiotherapy.`;
  const notify = await notifyPatient({
    appointment: updated,
    message,
    subject: 'Appointment Rescheduled | Spine Clinic Physiotherapy',
  });

  await logAudit({
    userId: req.user.id,
    action: 'RESCHEDULE_APPOINTMENT',
    entityType: 'APPOINTMENT',
    entityId: updated.id,
    details: { slotId: selectedSlot?.id || null, note: parsed.data.adminNote || null },
  });

  res.json({ appointment: updated, ...notify });
};

export const completeAppointment = async (req, res) => {
  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: { status: AppointmentStatus.COMPLETED },
    include: appointmentInclude,
  });

  await logAudit({
    userId: req.user.id,
    action: 'COMPLETE_APPOINTMENT',
    entityType: 'APPOINTMENT',
    entityId: updated.id,
    details: { status: updated.status },
  });

  res.json({ appointment: updated });
};

export const deleteAppointment = async (req, res) => {
  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  await prisma.appointment.delete({
    where: { id: appointment.id },
  });

  await logAudit({
    userId: req.user.id,
    action: 'DELETE_APPOINTMENT',
    entityType: 'APPOINTMENT',
    entityId: appointment.id,
    details: { fullName: appointment.fullName },
  });

  res.status(204).send();
};

export const getStats = async (req, res) => {
  const start = startOfDay(new Date());
  const end = endOfDay(new Date());

  const [
    totalAppointments,
    todayAppointments,
    pendingAppointments,
    acceptedAppointments,
    completedAppointments,
    rejectedAppointments,
    offlineAppointments,
    onlineAppointments,
    statusBreakdown,
    upcomingSlots,
    totalPatients,
    pendingFollowUps,
    holidayBlocks,
  ] = await Promise.all([
    prisma.appointment.count(),
    prisma.appointment.count({
      where: {
        preferredDate: {
          gte: start,
          lt: end,
        },
      },
    }),
    prisma.appointment.count({ where: { status: AppointmentStatus.PENDING } }),
    prisma.appointment.count({ where: { status: AppointmentStatus.ACCEPTED } }),
    prisma.appointment.count({ where: { status: AppointmentStatus.COMPLETED } }),
    prisma.appointment.count({ where: { status: AppointmentStatus.REJECTED } }),
    prisma.appointment.count({ where: { source: 'OFFLINE' } }),
    prisma.appointment.count({ where: { source: 'ONLINE' } }),
    prisma.appointment.groupBy({
      by: ['status'],
      _count: {
        status: true,
      },
    }),
    prisma.appointmentSlot.count({
      where: {
        date: { gte: start },
        isActive: true,
      },
    }),
    prisma.patient.count(),
    prisma.followUp.count({ where: { status: 'PENDING' } }),
    prisma.holidayBlock.count({
      where: {
        date: { gte: start },
      },
    }),
  ]);

  res.json({
    totalAppointments,
    todayAppointments,
    pendingAppointments,
    acceptedAppointments,
    completedAppointments,
    rejectedAppointments,
    offlineAppointments,
    onlineAppointments,
    upcomingSlots,
    totalPatients,
    pendingFollowUps,
    holidayBlocks,
    statusBreakdown,
  });
};

export const getCalendarAppointments = async (req, res) => {
  const baseDate = req.query.date ? new Date(req.query.date) : new Date();
  const start = startOfDay(baseDate);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);

  const appointments = await prisma.appointment.findMany({
    where: {
      preferredDate: {
        gte: start,
        lt: end,
      },
    },
    orderBy: [{ preferredDate: 'asc' }, { preferredTime: 'asc' }],
  });

  const grouped = appointments.reduce((accumulator, appointment) => {
    const key = appointment.preferredDate.toISOString().slice(0, 10);
    accumulator[key] = accumulator[key] || [];
    accumulator[key].push(appointment);
    return accumulator;
  }, {});

  res.json({ days: grouped });
};

export const getSlots = async (req, res) => {
  const parsed = slotQuerySchema.safeParse({ date: req.query.date || new Date().toISOString().slice(0, 10), service: req.query.service });
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const slots = await prisma.appointmentSlot.findMany({
    where: {
      date: normalizeSlotDate(parsed.data.date),
      ...(parsed.data.service ? { OR: [{ service: null }, { service: parsed.data.service }] } : {}),
    },
    include: {
      appointments: {
        where: { status: blockedStatuses },
      },
    },
    orderBy: { time: 'asc' },
  });

  const { allBlocks: holidayBlocks } = await getAvailabilityBlocksForDate(parsed.data.date);

  res.json({
    slots: slots.map((slot) => ({
      ...slot,
      bookedCount: slot.appointments.length,
      availableCount: Math.max(slot.capacity - slot.appointments.length, 0),
      isBlocked: isSlotBlockedByHoliday(holidayBlocks, slot.time),
    })),
    holidayBlocks,
  });
};

export const createSlot = async (req, res) => {
  const parsed = slotSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const slot = await prisma.appointmentSlot.create({
    data: {
      date: normalizeSlotDate(parsed.data.date),
      time: parsed.data.time,
      service: parsed.data.service || null,
      capacity: parsed.data.capacity,
      isActive: parsed.data.isActive,
      notes: parsed.data.notes || null,
    },
  });

  await logAudit({
    userId: req.user.id,
    action: 'CREATE_SLOT',
    entityType: 'SLOT',
    entityId: slot.id,
    details: { date: parsed.data.date, time: parsed.data.time, service: parsed.data.service || null },
  });

  res.status(201).json({ slot });
};

export const updateSlot = async (req, res) => {
  const parsed = slotSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const slot = await prisma.appointmentSlot.update({
    where: { id: req.params.id },
    data: {
      date: normalizeSlotDate(parsed.data.date),
      time: parsed.data.time,
      service: parsed.data.service || null,
      capacity: parsed.data.capacity,
      isActive: parsed.data.isActive,
      notes: parsed.data.notes || null,
    },
  });

  await logAudit({
    userId: req.user.id,
    action: 'UPDATE_SLOT',
    entityType: 'SLOT',
    entityId: slot.id,
    details: { date: parsed.data.date, time: parsed.data.time },
  });

  res.json({ slot });
};

export const deleteSlot = async (req, res) => {
  await prisma.appointmentSlot.delete({
    where: { id: req.params.id },
  });

  await logAudit({
    userId: req.user.id,
    action: 'DELETE_SLOT',
    entityType: 'SLOT',
    entityId: req.params.id,
    details: null,
  });

  res.status(204).send();
};

export const getRecentAuditLogs = async (req, res) => {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: {
      user: {
        select: {
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  res.json({ logs });
};

export const getPatients = async (req, res) => {
  const parsed = patientQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const patients = await prisma.patient.findMany({
    where: parsed.data.search
      ? {
          OR: [
            { fullName: { contains: parsed.data.search, mode: 'insensitive' } },
            { phone: { contains: parsed.data.search } },
          ],
        }
      : undefined,
    include: {
      appointments: {
        orderBy: { preferredDate: 'desc' },
        take: 5,
      },
      followUps: {
        orderBy: { followUpDate: 'asc' },
        take: 5,
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({ patients });
};

export const getPatientById = async (req, res) => {
  const patient = await prisma.patient.findUnique({
    where: { id: req.params.id },
    include: {
      appointments: {
        include: { slot: true },
        orderBy: { preferredDate: 'desc' },
      },
      followUps: {
        orderBy: { followUpDate: 'asc' },
      },
    },
  });

  if (!patient) {
    return res.status(404).json({ message: 'Patient not found.' });
  }

  res.json({ patient });
};

export const getFollowUps = async (req, res) => {
  const followUps = await prisma.followUp.findMany({
    include: {
      patient: true,
      appointment: true,
    },
    orderBy: { followUpDate: 'asc' },
  });

  res.json({ followUps });
};

export const createFollowUp = async (req, res) => {
  const parsed = followUpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const followUp = await prisma.followUp.create({
    data: {
      patientId: parsed.data.patientId,
      appointmentId: parsed.data.appointmentId || null,
      title: parsed.data.title,
      notes: parsed.data.notes || null,
      followUpDate: new Date(parsed.data.followUpDate),
      status: parsed.data.status,
    },
    include: {
      patient: true,
      appointment: true,
    },
  });

  await logAudit({
    userId: req.user.id,
    action: 'CREATE_FOLLOW_UP',
    entityType: 'FOLLOW_UP',
    entityId: followUp.id,
    details: { patientId: followUp.patientId, appointmentId: followUp.appointmentId },
  });

  res.status(201).json({ followUp });
};

export const updateFollowUp = async (req, res) => {
  const parsed = followUpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const followUp = await prisma.followUp.update({
    where: { id: req.params.id },
    data: {
      patientId: parsed.data.patientId,
      appointmentId: parsed.data.appointmentId || null,
      title: parsed.data.title,
      notes: parsed.data.notes || null,
      followUpDate: new Date(parsed.data.followUpDate),
      status: parsed.data.status,
      reminderSentAt: parsed.data.status === 'PENDING' ? null : undefined,
    },
    include: {
      patient: true,
      appointment: true,
    },
  });

  await logAudit({
    userId: req.user.id,
    action: 'UPDATE_FOLLOW_UP',
    entityType: 'FOLLOW_UP',
    entityId: followUp.id,
    details: { status: followUp.status },
  });

  res.json({ followUp });
};

export const getHolidayBlocks = async (req, res) => {
  const blocks = await prisma.holidayBlock.findMany({
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  });

  res.json({ holidayBlocks: blocks });
};

export const createHolidayBlock = async (req, res) => {
  const parsed = holidaySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const holidayBlock = await prisma.holidayBlock.create({
    data: {
      date: normalizeSlotDate(parsed.data.date),
      title: parsed.data.title,
      notes: parsed.data.notes || null,
      isFullDay: parsed.data.isFullDay,
      startTime: parsed.data.isFullDay ? null : parsed.data.startTime || null,
      endTime: parsed.data.isFullDay ? null : parsed.data.endTime || null,
    },
  });

  await logAudit({
    userId: req.user.id,
    action: 'CREATE_HOLIDAY_BLOCK',
    entityType: 'HOLIDAY',
    entityId: holidayBlock.id,
    details: { date: parsed.data.date, title: parsed.data.title },
  });

  res.status(201).json({ holidayBlock });
};

export const deleteHolidayBlock = async (req, res) => {
  await prisma.holidayBlock.delete({
    where: { id: req.params.id },
  });

  await logAudit({
    userId: req.user.id,
    action: 'DELETE_HOLIDAY_BLOCK',
    entityType: 'HOLIDAY',
    entityId: req.params.id,
    details: null,
  });

  res.status(204).send();
};

export const triggerReminders = async (req, res) => {
  const result = await runDueReminders(req.user.id);
  res.json({ message: 'Reminders processed successfully.', ...result });
};

export const getSettings = async (req, res) => {
  const settings = await getClinicSettings();
  res.json({ settings });
};

export const saveSettings = async (req, res) => {
  const parsed = clinicSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const uniqueClosedDays = [...new Set(parsed.data.weeklyClosedDays.filter((day) => day !== 0 || !parsed.data.sundayClosed))];
  const settings = await updateClinicSettings({
    sundayClosed: parsed.data.sundayClosed,
    openingTime: parsed.data.openingTime,
    closingTime: parsed.data.closingTime,
    weeklyClosedDays: uniqueClosedDays,
    recurringBreaks: parsed.data.recurringBreaks,
  });

  await logAudit({
    userId: req.user.id,
    action: 'UPDATE_SETTINGS',
    entityType: 'SETTINGS',
    entityId: settings.id,
    details: {
      sundayClosed: settings.sundayClosed,
      openingTime: settings.openingTime,
      closingTime: settings.closingTime,
      weeklyClosedDays: settings.weeklyClosedDays,
      recurringBreaks: settings.recurringBreaks,
    },
  });

  res.json({ settings });
};
