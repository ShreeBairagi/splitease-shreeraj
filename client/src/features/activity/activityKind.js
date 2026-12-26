// The server stores activity as plain text ("Goa stay added"). This works out which kind of
// event a line is, for the grey label under each event ("Goa Trip 2026 · Expense").
export function activityKind(text) {
  if (/ (added to|removed from) /.test(text)) return 'Member';
  if (/ group (created|updated)$/.test(text)) return 'Group';
  if (/ reminded /.test(text)) return 'Reminder';
  if (/ over its budget$/.test(text)) return 'Budget';
  if (/ paid .*₹|settled:|settled outside/.test(text)) return 'Payment';
  return 'Expense';
}
