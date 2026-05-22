export const startOfDay = (value) => {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

export const endOfDay = (value) => {
  const start = startOfDay(value);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
};

export const formatDateString = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const normalizeSlotDate = (value) => startOfDay(value);
