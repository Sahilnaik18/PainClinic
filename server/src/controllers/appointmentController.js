import prismaPkg from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { appointmentSchema, slotQuerySchema } from '../utils/validation.js';
import { sendEmail, sendWhatsAppMessage } from '../services/notificationService.js';
import { formatDateString, normalizeSlotDate } from '../utils/date.js';
import { getAvailabilityBlocksForDate, isSlotBlockedByHoliday } from '../services/holidayService.js';
import { upsertPatientFromAppointment } from '../services/patientService.js';
import { logAppointmentActivity } from '../services/appointmentActivityService.js';

const { AppointmentStatus } = prismaPkg;

const blockedStatuses = {
  notIn: [AppointmentStatus.REJECTED, AppointmentStatus.CANCELLED],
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

const serializeSlot = (slot) => ({
  id: slot.id,
  date: slot.date,
  time: slot.time,
  service: slot.service,
  capacity: slot.capacity,
  isActive: slot.isActive,
  notes: slot.notes,
  bookedCount: slot.appointments?.length || 0,
  availableCount: Math.max(slot.capacity - (slot.appointments?.length || 0), 0),
});

export const getAvailableSlots = async (req, res) => {
  const parsed = slotQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const targetDate = normalizeSlotDate(parsed.data.date);
  const { allBlocks } = await getAvailabilityBlocksForDate(targetDate);

  if (allBlocks.some((block) => block.isFullDay)) {
    return res.json({ slots: [], holidayBlocks: allBlocks });
  }

  const slots = await prisma.appointmentSlot.findMany({
    where: {
      date: targetDate,
      isActive: true,
      ...(parsed.data.service ? { OR: [{ service: null }, { service: parsed.data.service }] } : {}),
    },
    include: {
      appointments: {
        where: {
          status: blockedStatuses,
        },
      },
    },
    orderBy: { time: 'asc' },
  });

  const availableSlots = slots
    .map(serializeSlot)
    .filter((slot) => !isSlotBlockedByHoliday(allBlocks, slot.time))
    .filter((slot) => slot.availableCount > 0);

  res.json({ slots: availableSlots, holidayBlocks: allBlocks });
};

export const createAppointment = async (req, res) => {
  const parsed = appointmentSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  let selectedSlot = null;
  let preferredTime = parsed.data.preferredTime;

  if (parsed.data.slotId) {
    selectedSlot = await getSlotWithLoad(parsed.data.slotId);
    if (!selectedSlot || !selectedSlot.isActive) {
      return res.status(400).json({ message: 'Selected appointment slot is not available.' });
    }

    if (selectedSlot.appointments.length >= selectedSlot.capacity) {
      return res.status(409).json({ message: 'Selected appointment slot is already full.' });
    }

    preferredTime = selectedSlot.time;
  }

  if (!preferredTime) {
    return res.status(400).json({ message: 'Preferred time is required.' });
  }

  const { allBlocks } = await getAvailabilityBlocksForDate(selectedSlot ? selectedSlot.date : parsed.data.preferredDate);
  if (isSlotBlockedByHoliday(allBlocks, preferredTime)) {
    return res.status(409).json({ message: 'Selected slot falls within a holiday or blocked clinic time.' });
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
      preferredTime,
      complaint: parsed.data.complaint || null,
      status: AppointmentStatus.PENDING,
      slotId: selectedSlot?.id || null,
    },
    include: {
      slot: true,
      patient: true,
    },
  });

  await logAppointmentActivity({
    appointmentId: appointment.id,
    action: 'CREATED_ONLINE',
    label: 'Appointment requested',
    message: `Online booking request received for ${formatDateString(appointment.preferredDate)} at ${appointment.preferredTime}.`,
  });

  const clinicMessage = [
    'Hello Spine Clinic Physiotherapy,',
    '',
    'I would like to confirm my appointment request.',
    `Name: ${appointment.fullName}`,
    `Age: ${appointment.age}`,
    `Phone: ${appointment.phone}`,
    `Service: ${appointment.service}`,
    `Preferred Date: ${formatDateString(appointment.preferredDate)}`,
    `Preferred Time: ${appointment.preferredTime}`,
    `Complaint: ${appointment.complaint || 'N/A'}`,
  ].join('\n');

  const whatsapp = await sendWhatsAppMessage({
    phone: '919901958622',
    message: clinicMessage,
  });

  await sendEmail({
    to: appointment.email || '',
    subject: 'Appointment Request Received | Spine Clinic Physiotherapy',
    text: `Hello ${appointment.fullName}, your appointment request for ${appointment.service} on ${formatDateString(
      appointment.preferredDate
    )} at ${appointment.preferredTime} has been received. The clinic will confirm via WhatsApp.`,
    html: `<p>Hello ${appointment.fullName},</p><p>Your appointment request for <strong>${appointment.service}</strong> on <strong>${formatDateString(
      appointment.preferredDate
    )}</strong> at <strong>${appointment.preferredTime}</strong> has been received.</p><p>The clinic will confirm via WhatsApp shortly.</p>`,
  });

  res.status(201).json({
    message: 'Your appointment request has been submitted. Clinic will confirm via WhatsApp.',
    appointment,
    whatsappLink: whatsapp.link,
  });
};

export const getAppointmentById = async (req, res) => {
  const appointment = await prisma.appointment.findUnique({
    where: { id: req.params.id },
    include: { slot: true },
  });

  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found.' });
  }

  res.json(appointment);
};
