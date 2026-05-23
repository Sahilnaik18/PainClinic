export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

export const formatTime = (value) =>
  new Date(`2000-01-01T${value}`).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });

export const statusStyles = {
  PENDING: 'bg-amber-100 text-amber-700',
  ACCEPTED: 'bg-blue-100 text-blue-700',
  REJECTED: 'bg-red-100 text-red-700',
  RESCHEDULED: 'bg-purple-100 text-purple-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-slate-200 text-slate-700',
};

export const appointmentRowStyles = {
  PENDING: 'border-l-4 border-l-amber-400 bg-amber-50/40',
  ACCEPTED: 'border-l-4 border-l-blue-400 bg-blue-50/30',
  REJECTED: 'border-l-4 border-l-red-400 bg-red-50/30',
  RESCHEDULED: 'border-l-4 border-l-purple-400 bg-purple-50/30',
  COMPLETED: 'border-l-4 border-l-emerald-400 bg-emerald-50/30',
  CANCELLED: 'border-l-4 border-l-slate-300 bg-slate-50/40',
};

export const maxByCount = (items = [], key = 'count') =>
  Math.max(...items.map((item) => Number(item[key] || 0)), 1);

export const toTitleCase = (value = '') =>
  value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
