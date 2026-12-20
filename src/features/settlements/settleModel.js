import { dueFor, requestMemberRows, summarizeRequest } from '../../../shared/payments.js';

// Works out what the signed-in person sees in "Expense payments" (payment requests).
//   owed   requests where `meId` still has to pay        -> { request, due }
//   paid   requests that `meId` paid for and collects    -> { request, summary }
export function requestsForPerson({ requests, settlements, meId }) {
  const owed = requests
    .map(request => ({ request, due: dueFor(request, meId, settlements) }))
    .filter(item => item.due > 0);
  const paid = requests
    .filter(request => request.paidBy === meId)
    .map(request => ({ request, summary: summarizeRequest(request, settlements) }));
  return { owed, paid };
}

// Wording for the small status under an amount: "Unpaid" or "Partly paid".
export function paymentStatus(row) {
  return row?.status === 'partial' ? 'Partly paid' : 'Unpaid';
}

// The row of one member inside a request (undefined for the payer).
export const memberRow = (request, memberId, settlements) =>
  requestMemberRows(request, settlements).find(row => row.memberId === memberId);
