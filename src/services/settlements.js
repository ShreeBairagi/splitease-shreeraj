import { request } from './http.js';

// Group settlements and payment requests (see server/routes/settlements.js).
export const settlementsApi = {
  // One payment between two members of a group.
  create: (groupId, body) => request(`/groups/${groupId}/settlements`, { method: 'POST', body }),
  // Marks every suggested transfer of the group as paid.
  settleAll: groupId => request(`/groups/${groupId}/settle-all`, { method: 'POST', body: {} }),
  // Pays part or all of a payment request: { from, amount, method: 'app' | 'outside' }.
  pay: (requestId, body) => request(`/payment-requests/${requestId}/payments`, { method: 'POST', body }),
  // Asks people to pay back a shared cost: { title, amount, paidBy, participants }.
  createRequest: body => request('/payment-requests', { method: 'POST', body }),
};
