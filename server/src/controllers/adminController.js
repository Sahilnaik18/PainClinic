import prismaPkg from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import {
  appointmentMoveSchema,
  appointmentQuerySchema,
  clinicSettingsSchema,
  followUpSchema,
  holidaySchema,
  offlineAppointmentSchema,
  patientNotesSchema,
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
import { logAppointmentActivity } from '../services/appointmentActivityService.js';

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
  activities: {
    include: {
      user: {
        select: {
          name: true,
          email: true,
          role: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  },
};

const patientInclude = {
  appointments: {
    include: {
      slot: true,
    },
    orderBy: [{ preferredDate: 'desc' }, { preferredTime: 'desc' }],
  },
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

const getRangeFromPreset = (preset, fallbackDate) => {
  const today = startOfDay(fallbackDate || new Date());
  if (preset === 'today') {
    return { gte: today, lt: endOfDay(today) };
  }
  if (preset === 'tomorrow') {
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return { gte: tomorrow, lt: endOfDay(tomorrow) };
  }
  if (preset === 'week') {
    const weekEnd = new Date(today);
    weekEnd.setDate(weekEnd.getDate() + 7);
    return { gte: today, lt: weekEnd };
  }
  return null;
};

const buildAppointmentWhere = ({ status, date, search, source, phone, service, preset, dateFrom, dateTo }) => {
  const explicitDateRange = preset ? getRangeFromPreset(preset) : null;
  const dateRange =
    explicitDateRange ||
    (date
      ? {
          gte: startOfDay(date),
          lt: endOfDay(date),
        }
      : dateFrom || dateTo
        ? {
            ...(dateFrom ? { gte: startOfDay(dateFrom) } : {}),
            ...(dateTo ? { lt: endOfDay(dateTo) } : {}),
          }
        : undefined);

  return {
    ...(status ? { status } : {}),
    ...(source ? { source } : {}),
    ...(service ? { service: { contains: service, mode: 'insensitive' } } : {}),
    ...(phone ? { phone: { contains: phone } } : {}),
    ...(dateRange ? { preferredDate: dateRange } : {}),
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
};

const serializeAppointmentForCalendar = (appointment) => ({
  id: appointment.id,
  patientId: appointment.patientId,
  fullName: appointment.fullName,
  phone: appointment.phone,
  service: appointment.service,
  preferredDate: appointment.preferredDate,
  preferredTime: appointment.preferredTime,
  status: appointment.status,
  source: appointment.source,
  complaint: appointment.complaint,
});

const getPatientSummary = (patient) => {
  const totalVisits = patient.appointments.length;
  const activeCases = patient.appointments.filter((item) =>
    ['PENDING', 'ACCEPTED', 'RESCHEDULED'].includes(item.status)
  ).length;
  const completedCases = patient.appointments.filter((item) => item.status === 'COMPLETED').length;

  return {
    ...patient,
    painAreas: Array.isArray(patient.painAreas) ? patient.painAreas : [],
    metrics: {
      totalVisits,
      activeCases,
      completedCases,
    },
  };
};

export const getAppointments = async (req, res) => {
  const parsed = appointmentQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const { page, pageSize, ...rest } = parsed.data;
  const where = buildAppointmentWhere(rest);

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
      totalPages: Math.max(Math.ceil(total / pageSize), 1),
    },
  });
};

export const getAppointmentDetails = async (req, res) => {
  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  res.json({ appointment });
};

export const getTodayAppointments = async (req, res) => {
  const appointments = await prisma.appointment.findMany({
    where: {
      preferredDate: {
        gte: startOfDay(new Date()),
        lt: endOfDay(new Date()),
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

  await Promise.all([
    logAudit({
      userId: req.user.id,
      action: 'CREATE_OFFLINE_APPOINTMENT',
      entityType: 'APPOINTMENT',
      entityId: appointment.id,
      details: { source: appointment.source, status: appointment.status },
    }),
    logAppointmentActivity({
      appointmentId: appointment.id,
      userId: req.user.id,
      action: 'CREATED_OFFLINE',
      label: 'Offline appointment created',
      message: `Offline appointment added for ${appointment.fullName} at ${appointment.preferredTime}.`,
    }),
  ]);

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

  await Promise.all([
    logAudit({
      userId: req.user.id,
      action: 'ACCEPT_APPOINTMENT',
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      details: { status: updated.status },
    }),
    logAppointmentActivity({
      appointmentId: updated.id,
      userId: req.user.id,
      action: 'ACCEPTED',
      label: 'Appointment accepted',
      message: `Confirmed for ${formatDateString(updated.preferredDate)} at ${updated.preferredTime}.`,
    }),
  ]);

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

  await Promise.all([
    logAudit({
      userId: req.user.id,
      action: 'REJECT_APPOINTMENT',
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      details: { reason: parsed.data.reason },
    }),
    logAppointmentActivity({
      appointmentId: updated.id,
      userId: req.user.id,
      action: 'REJECTED',
      label: 'Appointment rejected',
      message: parsed.data.reason,
    }),
  ]);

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

  const targetDate = selectedSlot ? selectedSlot.date : parsed.data.rescheduledDate;
  const targetTime = selectedSlot ? selectedSlot.time : parsed.data.rescheduledTime;
  const { allBlocks: holidayBlocks } = await getAvailabilityBlocksForDate(targetDate);

  if (isSlotBlockedByHoliday(holidayBlocks, targetTime)) {
    return res.status(409).json({ message: 'Rescheduled time falls within a holiday or blocked clinic time.' });
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      status: AppointmentStatus.RESCHEDULED,
      rescheduledDate: selectedSlot ? selectedSlot.date : new Date(parsed.data.rescheduledDate),
      rescheduledTime: targetTime,
      preferredDate: selectedSlot ? selectedSlot.date : new Date(parsed.data.rescheduledDate),
      preferredTime: targetTime,
      slotId: selectedSlot?.id || appointment.slotId,
      adminNote: parsed.data.adminNote || appointment.adminNote,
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

  await Promise.all([
    logAudit({
      userId: req.user.id,
      action: 'RESCHEDULE_APPOINTMENT',
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      details: { slotId: selectedSlot?.id || null, note: parsed.data.adminNote || null },
    }),
    logAppointmentActivity({
      appointmentId: updated.id,
      userId: req.user.id,
      action: 'RESCHEDULED',
      label: 'Appointment rescheduled',
      message: `Moved to ${formatDateString(updated.preferredDate)} at ${updated.preferredTime}.`,
      metadata: {
        note: parsed.data.adminNote || null,
      },
    }),
  ]);

  res.json({ appointment: updated, ...notify });
};

export const moveAppointment = async (req, res) => {
  const parsed = appointmentMoveSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  const { allBlocks } = await getAvailabilityBlocksForDate(parsed.data.targetDate);
  if (isSlotBlockedByHoliday(allBlocks, parsed.data.targetTime)) {
    return res.status(409).json({ message: 'Target time falls inside a blocked clinic period.' });
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      preferredDate: new Date(parsed.data.targetDate),
      preferredTime: parsed.data.targetTime,
      rescheduledDate: new Date(parsed.data.targetDate),
      rescheduledTime: parsed.data.targetTime,
      status: AppointmentStatus.RESCHEDULED,
      reminderSentAt: null,
    },
    include: appointmentInclude,
  });

  await Promise.all([
    logAudit({
      userId: req.user.id,
      action: 'DRAG_RESCHEDULE_APPOINTMENT',
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      details: { date: parsed.data.targetDate, time: parsed.data.targetTime },
    }),
    logAppointmentActivity({
      appointmentId: updated.id,
      userId: req.user.id,
      action: 'DRAG_MOVED',
      label: 'Moved from calendar',
      message: `Dragged to ${formatDateString(updated.preferredDate)} at ${updated.preferredTime}.`,
    }),
  ]);

  res.json({ appointment: updated });
};

export const completeAppointment = async (req, res) => {
  const appointment = await getAppointmentOr404(req.params.id, res);
  if (!appointment) return;

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: { status: AppointmentStatus.COMPLETED },
    include: appointmentInclude,
  });

  await Promise.all([
    logAudit({
      userId: req.user.id,
      action: 'COMPLETE_APPOINTMENT',
      entityType: 'APPOINTMENT',
      entityId: updated.id,
      details: { status: updated.status },
    }),
    logAppointmentActivity({
      appointmentId: updated.id,
      userId: req.user.id,
      action: 'COMPLETED',
      label: 'Appointment completed',
      message: `Visit completed for ${updated.fullName}.`,
    }),
  ]);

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
  const today = startOfDay(new Date());
  const tomorrow = endOfDay(today);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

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
    recentAppointments,
    upcomingAppointments,
    overdueFollowUps,
    unsentFollowUps,
    todayBlockedSlots,
    weeklyAppointments,
    monthlyAppointments,
    allPatients,
  ] = await Promise.all([
    prisma.appointment.count(),
    prisma.appointment.count({
      where: {
        preferredDate: {
          gte: today,
          lt: tomorrow,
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
        date: { gte: today },
        isActive: true,
      },
    }),
    prisma.patient.count(),
    prisma.followUp.count({ where: { status: 'PENDING' } }),
    prisma.holidayBlock.count({
      where: {
        date: { gte: today },
      },
    }),
    prisma.appointment.findMany({
      where: {
        preferredDate: {
          gte: today,
          lt: weekEnd,
        },
      },
      orderBy: [{ preferredDate: 'asc' }, { preferredTime: 'asc' }],
    }),
    prisma.appointment.findMany({
      where: {
        preferredDate: {
          gte: today,
        },
        status: {
          in: ['PENDING', 'ACCEPTED', 'RESCHEDULED'],
        },
      },
      take: 5,
      orderBy: [{ preferredDate: 'asc' }, { preferredTime: 'asc' }],
    }),
    prisma.followUp.findMany({
      where: {
        status: 'PENDING',
        followUpDate: {
          lt: today,
        },
      },
      include: {
        patient: true,
      },
      orderBy: { followUpDate: 'asc' },
    }),
    prisma.followUp.findMany({
      where: {
        status: 'PENDING',
        reminderSentAt: null,
      },
      include: {
        patient: true,
      },
      orderBy: { followUpDate: 'asc' },
      take: 10,
    }),
    prisma.holidayBlock.findMany({
      where: {
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    }),
    prisma.appointment.findMany({
      where: {
        preferredDate: {
          gte: today,
          lt: weekEnd,
        },
      },
      orderBy: [{ preferredDate: 'asc' }, { preferredTime: 'asc' }],
    }),
    prisma.appointment.findMany({
      where: {
        preferredDate: {
          gte: monthStart,
        },
      },
      orderBy: [{ preferredDate: 'asc' }, { preferredTime: 'asc' }],
    }),
    prisma.patient.findMany({
      include: {
        appointments: true,
      },
    }),
  ]);

  const dailyMap = {};
  for (let index = 0; index < 7; index += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    dailyMap[date.toISOString().slice(0, 10)] = 0;
  }
  weeklyAppointments.forEach((appointment) => {
    const key = appointment.preferredDate.toISOString().slice(0, 10);
    if (dailyMap[key] !== undefined) dailyMap[key] += 1;
  });

  const monthlyMap = {};
  monthlyAppointments.forEach((appointment) => {
    const date = new Date(appointment.preferredDate);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    monthlyMap[key] = (monthlyMap[key] || 0) + 1;
  });

  const patientSessionSummary = allPatients.reduce(
    (accumulator, patient) => {
      const totalVisits = patient.appointments.length;
      const activeCases = patient.appointments.filter((item) =>
        ['PENDING', 'ACCEPTED', 'RESCHEDULED'].includes(item.status)
      ).length;
      const completedCases = patient.appointments.filter((item) => item.status === 'COMPLETED').length;

      accumulator.totalVisits += totalVisits;
      accumulator.activeCases += activeCases;
      accumulator.completedCases += completedCases;
      return accumulator;
    },
    { totalVisits: 0, activeCases: 0, completedCases: 0 }
  );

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
    charts: {
      dailyBookings: Object.entries(dailyMap).map(([date, count]) => ({ date, count })),
      monthlyBookings: Object.entries(monthlyMap).map(([month, count]) => ({ month, count })),
      statusComparison: [
        { label: 'Pending', count: pendingAppointments },
        { label: 'Completed', count: completedAppointments },
      ],
      sourceComparison: [
        { label: 'Online', count: onlineAppointments },
        { label: 'Offline', count: offlineAppointments },
      ],
    },
    reminders: {
      todayFollowUps: pendingFollowUps,
      overdueFollowUps: overdueFollowUps.length,
      remindersNotSent: unsentFollowUps.length,
      overdueItems: overdueFollowUps,
      unsentItems: unsentFollowUps,
    },
    upcoming: {
      nextAppointments: upcomingAppointments,
      pendingConfirmations: pendingAppointments,
      overdueFollowUps: overdueFollowUps.length,
      todayBlockedSlots: todayBlockedSlots.length,
      blockedItems: todayBlockedSlots,
    },
    sessionSummary: patientSessionSummary,
  });
};

export const getCalendarAppointments = async (req, res) => {
  const baseDate = req.query.date ? new Date(req.query.date) : new Date();
  const start = startOfDay(baseDate);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);

  const [appointments, blocks] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        preferredDate: {
          gte: start,
          lt: end,
        },
      },
      include: {
        patient: true,
      },
      orderBy: [{ preferredDate: 'asc' }, { preferredTime: 'asc' }],
    }),
    prisma.holidayBlock.findMany({
      where: {
        date: {
          gte: start,
          lt: end,
        },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    }),
  ]);

  const grouped = {};
  appointments.forEach((appointment) => {
    const key = appointment.preferredDate.toISOString().slice(0, 10);
    grouped[key] = grouped[key] || [];
    grouped[key].push(serializeAppointmentForCalendar(appointment));
  });

  const blockedByDay = {};
  blocks.forEach((block) => {
    const key = block.date.toISOString().slice(0, 10);
    blockedByDay[key] = blockedByDay[key] || [];
    blockedByDay[key].push(block);
  });

  res.json({ days: grouped, blockedByDay });
};

export const getSlots = async (req, res) => {
  const parsed = slotQuerySchema.safeParse({
    date: req.query.date || new Date().toISOString().slice(0, 10),
    service: req.query.service,
  });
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
    take: 40,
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
            { email: { contains: parsed.data.search, mode: 'insensitive' } },
          ],
        }
      : undefined,
    include: {
      appointments: {
        orderBy: { preferredDate: 'desc' },
      },
      followUps: {
        orderBy: { followUpDate: 'asc' },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({ patients: patients.map(getPatientSummary) });
};

export const getPatientById = async (req, res) => {
  const patient = await prisma.patient.findUnique({
    where: { id: req.params.id },
    include: patientInclude,
  });

  if (!patient) {
    return res.status(404).json({ message: 'Patient not found.' });
  }

  res.json({ patient: getPatientSummary(patient) });
};

export const updatePatientNotes = async (req, res) => {
  const parsed = patientNotesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const patient = await prisma.patient.update({
    where: { id: req.params.id },
    data: {
      notes: parsed.data.notes || null,
      diagnosisNotes: parsed.data.diagnosisNotes || null,
      painAreas: parsed.data.painAreas,
      treatmentPlan: parsed.data.treatmentPlan || null,
      sessionNotes: parsed.data.sessionNotes || null,
      precautions: parsed.data.precautions || null,
    },
    include: patientInclude,
  });

  await logAudit({
    userId: req.user.id,
    action: 'UPDATE_PATIENT_NOTES',
    entityType: 'PATIENT',
    entityId: patient.id,
    details: { painAreas: parsed.data.painAreas },
  });

  res.json({ patient: getPatientSummary(patient) });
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
