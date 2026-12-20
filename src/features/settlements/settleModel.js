import { dueFor, findPayable, requestMemberRows, summarizeRequest } from '../../../shared/payments.js';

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
