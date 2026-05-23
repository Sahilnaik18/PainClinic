import { prisma } from '../utils/prisma.js';

export const logAppointmentActivity = async ({
  appointmentId,
  userId,
  action,
  label,
  message,
  metadata,
}) => {
  try {
    await prisma.appointmentActivity.create({
      data: {
        appointmentId,
        userId,
        action,
        label,
        message: message || null,
        metadata: metadata || undefined,
      },
    });
  } catch (error) {
    console.error('Failed to write appointment activity', error);
  }
};
