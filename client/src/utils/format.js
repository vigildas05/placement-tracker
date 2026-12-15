// Deadlines are stored as UTC midnight (from <input type="date">), so format them in UTC
// to avoid showing the previous day in negative-offset time zones.
export const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// "2025-03-01T00:00:00.000Z" -> "2025-03-01" for <input type="date">
export const toDateInputValue = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const formatStipend = (value) =>
  value == null ? '—' : `${new Intl.NumberFormat().format(value)} / month`;

export const daysUntil = (value) => {
  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const target = new Date(value);
  const targetUtc = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  return Math.round((targetUtc - todayUtc) / (24 * 60 * 60 * 1000));
};

export const describeDeadline = (value) => {
  const days = daysUntil(value);
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days < 0) return `${Math.abs(days)} day(s) overdue`;
  return `Due in ${days} days`;
};

export const getErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong';

// Server validation errors ([{ field, message }]) -> { field: message }
export const getFieldErrors = (error) =>
  Object.fromEntries((error?.response?.data?.errors || []).map(({ field, message }) => [field, message]));
