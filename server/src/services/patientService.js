import { prisma } from '../utils/prisma.js';

export const upsertPatientFromAppointment = async ({ fullName, phone, email, age, notes }) =>
  prisma.patient.upsert({
    where: { phone },
    update: {
      fullName,
      email: email || undefined,
      age: age || undefined,
      notes: notes || undefined,
      sessionNotes: notes || undefined,
      lastVisitAt: new Date(),
    },
    create: {
      fullName,
      phone,
      email: email || null,
      age: age || null,
      notes: notes || null,
      sessionNotes: notes || null,
      lastVisitAt: new Date(),
    },
  });
