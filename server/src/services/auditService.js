import { prisma } from '../utils/prisma.js';

export const logAudit = async ({ userId, action, entityType, entityId, details }) => {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        details,
      },
    });
  } catch (error) {
    console.error('Failed to write audit log', error);
  }
};
