import { z } from 'zod';

export const appointmentSchema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  age: z.coerce.number().min(1, 'Age is required').max(120, 'Enter a valid age'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10 digit Indian mobile number'),
  email: z.union([z.string().email('Enter a valid email address'), z.literal('')]).optional(),
  service: z.string().min(1, 'Please select a service'),
  preferredDate: z.string().min(1, 'Please choose a preferred date'),
  preferredTime: z.string().optional(),
  slotId: z.string().optional(),
  complaint: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password is required'),
});
