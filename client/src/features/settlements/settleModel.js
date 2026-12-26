import { dueFor, findPayable, requestMemberRows, summarizeRequest } from '../../../../shared/payments.js';

// Group expenses and payment requests are tracked the same way (see shared/payments.js).
// `data` is the app state: { expenses, settlements, paymentRequests, ... }.
const allPayables = data => [...(data.paymentRequests || []), ...data.expenses];

// Works out what the signed-in person sees in "Expense payments".
//   owed   things `meId` still has to pay        -> { request, due }
//   paid   things that `meId` paid for and collects -> { request, summary }  (open ones first)
export function requestsForPerson({ data, meId }) {
  const owed = allPayables(data)
    .map(request => ({ request, due: dueFor(request, meId, data) }))
    .filter(item => item.due > 0);
  const paid = allPayables(data)
    .filter(request => request.paidBy === meId)
    .map(request => ({ request, summary: summarizeRequest(request, data) }))
    .filter(item => item.summary.rows.length > 0)
    .sort((a, b) => Number(b.summary.outstanding > 0) - Number(a.summary.outstanding > 0));
  return { owed, paid };
}

// An expense or payment request by id (undefined when it does not exist).
export const findRequest = (data, id) => findPayable(id, data)?.payable;

// Wording for the small status under an amount: "Unpaid" or "Part paid".
export function paymentStatus(row) {
  return row?.status === 'partial' ? 'Part paid' : 'Unpaid';
}

// The row of one member inside a request (undefined for the payer).
export const memberRow = (request, memberId, data) =>
  requestMemberRows(request, data).find(row => row.memberId === memberId);

// Transfers (suggested or completed) that the person pays or receives.
export const involving = (transfers, meId) =>
  transfers.filter(item => item.from === meId || item.to === meId);

// The group summary reduced to the signed-in person: only their transfers and totals.
export function mySummary(summary, meId) {
  const transfers = involving(summary.transfers, meId);
  const completed = involving(summary.completed, meId);
  const sum = list => Math.round(list.reduce((total, item) => total + item.amount * 100, 0)) / 100;
  return { ...summary, transfers, completed, pendingTotal: sum(transfers), settledTotal: sum(completed) };
}

// ---------- Settle Up: per person ----------

// Everything between the signed-in person and ONE other person, taken expense by expense:
//   { direction, payable, row }
//     direction 'owe'   the other person paid, `row` is my share of it
//     direction 'owed'  I paid, `row` is the other person's share of it
//   row.status is 'unpaid' | 'partial' | 'paid' (see shared/payments.js)
export function dealsWith(data, meId, personId) {
  const deals = [];
  for (const payable of allPayables(data)) {
    if (payable.paidBy === personId) {
      const row = memberRow(payable, meId, data);
      if (row) deals.push({ direction: 'owe', payable, row });
    } else if (payable.paidBy === meId) {
      const row = memberRow(payable, personId, data);
      if (row) deals.push({ direction: 'owed', payable, row });
    }
  }
  return deals;
}

const sumDue = deals => Math.round(deals.reduce((total, item) => total + item.row.due * 100, 0)) / 100;

// The Settle Up overview for the signed-in person. Two lists of people, each with what is still
// unpaid: `owe` (people I have to pay) and `owed` (people who have to pay me).
//   { owe: [{ personId, deals, total }], owed: [...], oweTotal, owedTotal }
export function settleOverview(data, meId) {
  const others = data.users.map(user => user.id).filter(id => id !== meId);
  const owe = [];
  const owed = [];
  for (const personId of others) {
    const open = dealsWith(data, meId, personId).filter(item => item.row.due > 0);
    const mine = open.filter(item => item.direction === 'owe');
    const theirs = open.filter(item => item.direction === 'owed');
    if (mine.length) owe.push({ personId, deals: mine, total: sumDue(mine) });
    if (theirs.length) owed.push({ personId, deals: theirs, total: sumDue(theirs) });
  }
  const bigFirst = (a, b) => b.total - a.total;
  owe.sort(bigFirst);
  owed.sort(bigFirst);
  return {
    owe,
    owed,
    oweTotal: Math.round(owe.reduce((total, item) => total + item.total * 100, 0)) / 100,
    owedTotal: Math.round(owed.reduce((total, item) => total + item.total * 100, 0)) / 100,
  };
}

// Money moved between the signed-in person and others, newest first (settlements are stored oldest first).
// `groupId` limits it to one group ('' = all, 'none' = payment requests that have no group).
export function paymentHistory(data, meId, { groupId = '', personId = '' } = {}) {
  return data.settlements
    .filter(item => item.from === meId || item.to === meId)
    .filter(item => !personId || item.from === personId || item.to === personId)
    .filter(item => !groupId || (groupId === 'none' ? !item.groupId : item.groupId === groupId))
    .slice()
    .reverse();
}

// The expense or request a settlement paid for (undefined for a plain group transfer).
export const payableOfSettlement = (data, item) => findRequest(data, item.expenseId || item.requestId);

// "2 unpaid expenses"
export const unpaidCount = count => `${count} unpaid expense${count === 1 ? '' : 's'}`;

// The latest reminder sent for a payable to a person (undefined when none), and whether it is still
// "today" (one reminder per person per expense per day).
export const latestReminder = (data, payableId, toId) =>
  (data.reminders || []).filter(item => item.payableId === payableId && item.to === toId).at(-1);
export const remindedToday = reminder => Boolean(reminder) && Date.now() - Date.parse(reminder.at) < 24 * 60 * 60 * 1000;
