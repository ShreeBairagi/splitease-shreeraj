// Rules for per-payment tracking ("Cloth, Kunal paid ₹3,000, split between 3").
//
// A "payable" is anything somebody paid for that other people owe them a share of. There are two:
//
//   group expense   { id, groupId, title, amount, paidBy, splits }       (data.expenses)
//   payment request { id, title, amount, paidBy, splits }  no groupId    (data.paymentRequests)
//       paidBy = the person who already paid the full amount (the one collecting money)
//       splits = each participant's share (the payer's own share included)
//
// Every member except the payer owes the payer their share. What they pay back is stored as a
// settlement record with one extra link to the thing it pays for:
//
//   { id, groupId, expenseId | requestId, from, to, amount, date, method }
//       from   = participant paying their share      to = the payer
//       method = 'app' (paid in SplitEasy) or 'outside' (settled in cash/UPI, closed by the payer)
//       groupId = the expense's group, or null for a payment request
//
// Rules (nothing is stored, what is due is always worked out):
//   1. due = share - payments linked to this expense/request - group settlements allocated to it.
//   2. A payment linked to a group expense is a normal settlement of that group, so
//      shared/balances.js subtracts it from the debtor's balance like any other settlement.
//      Payments of a payment request have groupId null and never touch group balances.
//   3. Group settlements WITHOUT a link ("Mark as Settled", or a manual transfer) pay off dues
//      from the same payer first-in-first-out, in expense order, so the per-expense list never
//      keeps showing something the group balance says is already settled. See allocateGroupSettlements.
//   4. Overpaying is impossible: the server rejects an amount above the remaining due.

const toPaise = amount => Math.round(Number(amount) * 100);

const isLinked = item => Boolean(item.requestId || item.expenseId);

// Payments linked to one expense or request.
export const paymentsFor = (payable, settlements) =>
  settlements.filter(item => item.requestId === payable.id || item.expenseId === payable.id);

// For each expense, how much of each member's share is already covered by unlinked group
// settlements: { expenseId: { memberId: paise } }. A settlement from M to P covers M's open
// shares of expenses P paid, oldest expense first.
export function allocateGroupSettlements(expenses, settlements) {
  const pool = {};
  for (const item of settlements) {
    if (!item.groupId || isLinked(item)) continue;
    const key = `${item.groupId}|${item.from}|${item.to}`;
    pool[key] = (pool[key] || 0) + toPaise(item.amount);
  }
  const covered = {};
  for (const expense of expenses) {
    covered[expense.id] = {};
    for (const [memberId, share] of Object.entries(expense.splits || {})) {
      if (memberId === expense.paidBy) continue;
      const key = `${expense.groupId}|${memberId}|${expense.paidBy}`;
      const linkedPaise = paymentsFor(expense, settlements)
        .filter(item => item.from === memberId)
        .reduce((sum, item) => sum + toPaise(item.amount), 0);
      const open = Math.max(0, toPaise(share) - linkedPaise);
      const take = Math.min(open, pool[key] || 0);
      if (take > 0) {
        covered[expense.id][memberId] = take;
        pool[key] -= take;
      }
    }
  }
  return covered;
}

// One row per person who owes the payer: { memberId, share, paid, due, status }.
//   status: 'paid' (nothing due), 'partial' (some paid) or 'unpaid'
// `data` is { expenses, settlements } (the lists may hold other groups' items).
export function requestMemberRows(payable, data) {
  const settlements = data.settlements || [];
  const covered = payable.groupId
    ? allocateGroupSettlements((data.expenses || []).filter(item => item.groupId === payable.groupId), settlements)[payable.id] || {}
    : {};
  const payments = paymentsFor(payable, settlements);
  return Object.entries(payable.splits || {})
    .filter(([memberId]) => memberId !== payable.paidBy)
    .map(([memberId, share]) => {
      const paidPaise =
        payments.filter(item => item.from === memberId).reduce((sum, item) => sum + toPaise(item.amount), 0) +
        (covered[memberId] || 0);
      const duePaise = Math.max(0, toPaise(share) - paidPaise);
      let status = 'unpaid';
      if (duePaise === 0) status = 'paid';
      else if (paidPaise > 0) status = 'partial';
      return { memberId, share, paid: Math.min(paidPaise, toPaise(share)) / 100, due: duePaise / 100, status };
    });
}

// What one member still has to pay on a payable (0 for the payer or a non-participant).
export const dueFor = (payable, memberId, data) =>
  requestMemberRows(payable, data).find(row => row.memberId === memberId)?.due || 0;

// Finds an expense or payment request by id: { payable, kind: 'expense' | 'request' }.
export function findPayable(id, { expenses = [], paymentRequests = [] }) {
  const request = paymentRequests.find(item => item.id === id);
  if (request) return { payable: request, kind: 'request' };
  const expense = expenses.find(item => item.id === id);
  return expense ? { payable: expense, kind: 'expense' } : null;
}

// Totals for the person who paid: expected from others, collected so far, still to collect.
export function summarizeRequest(request, data) {
  const rows = requestMemberRows(request, data);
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
