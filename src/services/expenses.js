import { request } from './http.js';

export const expensesApi = {
  create: body => request('/expenses', { method: 'POST', body }),
  update: (expenseId, body) => request(`/expenses/${expenseId}`, { method: 'PATCH', body }),
  remove: expenseId => request(`/expenses/${expenseId}`, { method: 'DELETE' }),
};
