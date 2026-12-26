// Expense dates are saved as "YYYY-MM-DD". Older saved expenses hold text like "25 Dec"
// (day and month only), so everything here reads both.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const isoPattern = /^\d{4}-\d{2}-\d{2}$/;

const pad = number => String(number).padStart(2, '0');

// Today as "YYYY-MM-DD" in the person's own time zone.
export function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// "2026-12-25" stays as it is; "25 Dec" becomes "<defaultYear>-12-25". Returns '' if unreadable.
export function toIsoDate(value, defaultYear = new Date().getFullYear()) {
  const text = String(value || '').trim();
  if (isoPattern.test(text)) return text;
  const match = text.match(/^(\d{1,2})\s+([A-Za-z]{3})/);
  const month = match ? MONTHS.indexOf(match[2].toLowerCase()) : -1;
  if (month < 0) return '';
  return `${defaultYear}-${pad(month + 1)}-${pad(Number(match[1]))}`;
}

const parts = (options, isoDate) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`));

// "25 Dec" - used in the expense list.
export function formatShortDate(value, defaultYear) {
  const iso = toIsoDate(value, defaultYear);
  return iso ? parts({ day: 'numeric', month: 'short' }, iso) : String(value || '');
}

// "20 December 2026" - used on the date field.
export function formatLongDate(value, defaultYear) {
  const iso = toIsoDate(value, defaultYear);
  return iso ? parts({ day: 'numeric', month: 'long', year: 'numeric' }, iso) : '';
}
