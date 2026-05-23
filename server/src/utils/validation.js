import { z } from 'zod';

const optionalText = z
  .string()
  .optional()
  .transform((value) => (value && value.trim() ? value.trim() : undefined));

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerAdminSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['ADMIN', 'RECEPTIONIST']).default('RECEPTIONIST'),
});

export const appointmentSchema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  age: z.coerce.number().int().min(1).max(120),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Valid Indian mobile number required'),
  email: z.string().email('Enter a valid email address').optional().or(z.literal('')),
  service: z.string().min(1, 'Service is required'),
  preferredDate: z.string().min(1, 'Preferred date is required'),
  preferredTime: z.string().optional().or(z.literal('')),
  slotId: z.string().optional(),
  complaint: z.string().optional().or(z.literal('')),
});

export const rejectionSchema = z.object({
  reason: z.string().min(3, 'Rejection reason is required'),
});

export const rescheduleSchema = z.object({
  rescheduledDate: z.string().min(1, 'New date is required'),
  rescheduledTime: z.string().min(1, 'New time is required'),
  adminNote: z.string().optional(),
  slotId: z.string().optional(),
});

export const slotSchema = z.object({
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  service: z.string().optional().or(z.literal('')),
  capacity: z.coerce.number().int().min(1).max(20).default(1),
  isActive: z.coerce.boolean().optional().default(true),
  notes: z.string().optional(),
});

export const appointmentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(10),
  status: optionalText,
  date: optionalText,
  search: optionalText,
  phone: optionalText,
  service: optionalText,
  preset: optionalText,
  dateFrom: optionalText,
  dateTo: optionalText,
  source: z.preprocess((value) => (value === '' ? undefined : value), z.enum(['ONLINE', 'OFFLINE']).optional()),
});

export const slotQuerySchema = z.object({
  date: z.string().min(1, 'Date is required'),
  service: optionalText,
});

export const offlineAppointmentSchema = appointmentSchema.extend({
  source: z.literal('OFFLINE').default('OFFLINE'),
  status: z.enum(['PENDING', 'ACCEPTED', 'COMPLETED']).default('ACCEPTED'),
  adminNote: z.string().optional(),
});

export const followUpSchema = z.object({
  patientId: z.string().min(1, 'Patient is required'),
  appointmentId: z.string().optional(),
  title: z.string().min(2, 'Follow-up title is required'),
  notes: z.string().optional(),
  followUpDate: z.string().min(1, 'Follow-up date is required'),
  status: z.enum(['PENDING', 'DONE', 'MISSED', 'CANCELLED']).default('PENDING'),
});

export const holidaySchema = z
  .object({
    date: z.string().min(1, 'Holiday date is required'),
    title: z.string().min(2, 'Holiday title is required'),
    notes: z.string().optional(),
    isFullDay: z.coerce.boolean().default(true),
    startTime: z.string().optional().or(z.literal('')),
    endTime: z.string().optional().or(z.literal('')),
  })
  .refine(
    (value) => value.isFullDay || (value.startTime && value.endTime),
    'Start time and end time are required for partial-day blocks'
  );

export const patientQuerySchema = z.object({
  search: optionalText,
});

export const patientNotesSchema = z.object({
  notes: z.string().optional().or(z.literal('')),
  diagnosisNotes: z.string().optional().or(z.literal('')),
  painAreas: z.array(z.string()).default([]),
  treatmentPlan: z.string().optional().or(z.literal('')),
  sessionNotes: z.string().optional().or(z.literal('')),
  precautions: z.string().optional().or(z.literal('')),
});

export const appointmentMoveSchema = z.object({
  targetDate: z.string().min(1, 'New date is required'),
  targetTime: z.string().min(1, 'New time is required'),
});

const recurringBreakSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  label: z.string().min(2, 'Break label is required'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().min(1, 'End time is required'),
});

export const clinicSettingsSchema = z.object({
  sundayClosed: z.coerce.boolean().default(true),
  openingTime: z.string().min(1, 'Opening time is required'),
  closingTime: z.string().min(1, 'Closing time is required'),
  weeklyClosedDays: z.array(z.coerce.number().int().min(0).max(6)).default([]),
  recurringBreaks: z.array(recurringBreakSchema).default([]),
});
