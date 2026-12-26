// Helpers for showing money, names and dates.

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

// 1234.5 -> "₹1,234.50"
export const money = value => rupees.format(Number(value) || 0);

// "Riya Sharma" -> "RS"
export const initials = name =>
  String(name || 'U')
    .split(/\s+/)
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const dayOnly = new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'UTC' });
const monthAndYear = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

// Groups store startDate and endDate as "YYYY-MM-DD"; this builds the text shown on screen:
//   "20–25 December 2026" (same month) or "28 December 2026 – 2 January 2027".
export function formatDateRange(startDate, endDate) {
  if (!startDate || !endDate) return 'Dates to be decided';
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (startDate === endDate) return fullDate.format(start);
  if (startDate.slice(0, 7) === endDate.slice(0, 7)) {
    return `${dayOnly.format(start)}–${dayOnly.format(end)} ${monthAndYear.format(end)}`;
  }
  return `${fullDate.format(start)} – ${fullDate.format(end)}`;
}
