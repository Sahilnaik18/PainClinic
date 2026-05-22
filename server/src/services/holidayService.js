import { prisma } from '../utils/prisma.js';
import { normalizeSlotDate } from '../utils/date.js';
import { getClinicSettings } from './settingsService.js';

export const isTimeWithinBlock = (time, startTime, endTime) => {
  if (!time || !startTime || !endTime) return false;
  return time >= startTime && time <= endTime;
};

export const getHolidayBlocksForDate = async (date) =>
  prisma.holidayBlock.findMany({
    where: {
      date: normalizeSlotDate(date),
    },
  });

export const isSlotBlockedByHoliday = (blocks, time) =>
  blocks.some((block) => block.isFullDay || isTimeWithinBlock(time, block.startTime, block.endTime));

const buildRecurringBlocks = (date, settings) => {
  const dayOfWeek = new Date(date).getDay();
  const blocks = [];

  if (settings.sundayClosed && dayOfWeek === 0) {
    blocks.push({
      id: `recurring-sunday-${normalizeSlotDate(date).toISOString()}`,
      title: 'Sunday Closed',
      isFullDay: true,
      date: normalizeSlotDate(date),
      startTime: null,
      endTime: null,
      source: 'RECURRING',
    });
  }

  if (settings.weeklyClosedDays.includes(dayOfWeek)) {
    blocks.push({
      id: `recurring-closed-${dayOfWeek}-${normalizeSlotDate(date).toISOString()}`,
      title: 'Weekly Closed Day',
      isFullDay: true,
      date: normalizeSlotDate(date),
      startTime: null,
      endTime: null,
      source: 'RECURRING',
    });
  }

  for (const breakRule of settings.recurringBreaks) {
    if (breakRule.dayOfWeek === dayOfWeek) {
      blocks.push({
        id: `recurring-break-${dayOfWeek}-${breakRule.startTime}-${breakRule.endTime}`,
        title: breakRule.label,
        isFullDay: false,
        date: normalizeSlotDate(date),
        startTime: breakRule.startTime,
        endTime: breakRule.endTime,
        source: 'RECURRING',
      });
    }
  }

  return blocks;
};

export const getAvailabilityBlocksForDate = async (date) => {
  const [holidayBlocks, settings] = await Promise.all([getHolidayBlocksForDate(date), getClinicSettings()]);
  const recurringBlocks = buildRecurringBlocks(date, settings);

  return {
    holidayBlocks,
    recurringBlocks,
    allBlocks: [...holidayBlocks, ...recurringBlocks],
    settings,
  };
};
