import { prisma } from '../utils/prisma.js';

const defaultSettings = {
  id: 'default',
  sundayClosed: true,
  openingTime: '08:00',
  closingTime: '14:00',
  weeklyClosedDays: [],
  recurringBreaks: [],
};

export const getClinicSettings = async () => {
  const settings = await prisma.clinicSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: defaultSettings,
  });

  return {
    ...settings,
    weeklyClosedDays: Array.isArray(settings.weeklyClosedDays) ? settings.weeklyClosedDays : [],
    recurringBreaks: Array.isArray(settings.recurringBreaks) ? settings.recurringBreaks : [],
  };
};

export const updateClinicSettings = async ({ sundayClosed, openingTime, closingTime, weeklyClosedDays, recurringBreaks }) =>
  prisma.clinicSetting.upsert({
    where: { id: 'default' },
    update: {
      sundayClosed,
      openingTime,
      closingTime,
      weeklyClosedDays,
      recurringBreaks,
    },
    create: {
      id: 'default',
      sundayClosed,
      openingTime,
      closingTime,
      weeklyClosedDays,
      recurringBreaks,
    },
  });
