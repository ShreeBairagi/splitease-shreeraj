// Rules for payment requests ("Cloth, Kunal paid ₹3,000, split between 3").
//
// A payment request is a one-off shared cost that lives outside any group, so it never changes
// group balances. Shapes (all stored in the JSON database, see server/data/seed.json):
//
//   paymentRequest { id, title, amount, date, paidBy, splitMethod, splits: { userId: amount } }
//       paidBy = the person who already paid the full amount (the one collecting money)
//       splits = what each participant's share is (the payer's own share included)
//
//   payment (a settlement record with extra fields)
//       { id, groupId: null, requestId, from, to, amount, date, method }
//       from   = participant paying their share      to = the request's payer
//       method = 'app' (paid through SplitEasy) or 'outside' (settled in cash/UPI by hand)
//
// Nothing here is stored: what is still due is always worked out as share minus payments.

const toPaise = amount => Math.round(Number(amount) * 100);

// Payments that belong to one request.
export const paymentsFor = (request, settlements) =>
  settlements.filter(item => item.requestId === request.id);

// One row per person who owes the payer: { memberId, share, paid, due, status }.
//   status: 'paid' (nothing due), 'partial' (some paid) or 'unpaid'
export function requestMemberRows(request, settlements) {
  const payments = paymentsFor(request, settlements);
  return Object.entries(request.splits || {})
    .filter(([memberId]) => memberId !== request.paidBy)
    .map(([memberId, share]) => {
      const paidPaise = payments
        .filter(item => item.from === memberId)
        .reduce((sum, item) => sum + toPaise(item.amount), 0);
      const duePaise = Math.max(0, toPaise(share) - paidPaise);
      let status = 'unpaid';
      if (duePaise === 0) status = 'paid';
      else if (paidPaise > 0) status = 'partial';
      return { memberId, share, paid: paidPaise / 100, due: duePaise / 100, status };
    });
}

// What one member still has to pay on a request (0 for the payer or a non-participant).
export const dueFor = (request, memberId, settlements) =>
  requestMemberRows(request, settlements).find(row => row.memberId === memberId)?.due || 0;

// Totals for the person who paid: expected from others, collected so far, still to collect.
export function summarizeRequest(request, settlements) {
  const rows = requestMemberRows(request, settlements);
  const sum = key => rows.reduce((total, row) => total + toPaise(row[key]), 0) / 100;
  return {
    rows,
    memberCount: Object.keys(request.splits || {}).length,
    payerShare: request.splits?.[request.paidBy] || 0,
    expected: sum('share'),
    collected: sum('paid'),
    outstanding: sum('due'),
  };
}

export const participantCount = request => Object.keys(request.splits || {}).length;

// "Split evenly among 3"
export function describeSplit(request) {
  const count = participantCount(request);
  const method = String(request.splitMethod || 'Evenly').toLowerCase();
  return `Split ${method} among ${count}`;
}
