import { request } from './http.js';

// Group settlements and payment requests (see mock-server/routes/settlements.js).
export const settlementsApi = {
  // One payment between two members of a group.
  create: (groupId, body) => request(`/groups/${groupId}/settlements`, { method: 'POST', body }),
  // Marks the group's suggested transfers as paid (only the ones involving memberId, when given).
  settleAll: (groupId, memberId) => request(`/groups/${groupId}/settle-all`, { method: 'POST', body: { memberId } }),
  // Pays part or all of ONE payment: `id` is a group expense id or a payment request id.
  // Body: { from, amount, method: 'app' | 'outside' }.
  pay: (requestId, body) => request(`/payment-requests/${requestId}/payments`, { method: 'POST', body }),
  // "Ping": the person who is owed reminds one member to pay. Body: { from, to }.
  remind: (payableId, body) => request(`/payment-requests/${payableId}/remind`, { method: 'POST', body }),
  // Asks people to pay back a shared cost: { title, amount, paidBy, participants }.
  createRequest: body => request('/payment-requests', { method: 'POST', body }),
};
