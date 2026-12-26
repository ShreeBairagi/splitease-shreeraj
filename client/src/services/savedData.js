// Calls to the real backend in server/ (Express + MongoDB).
// The other service files still talk to the mock server through http.js.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

async function request(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only throws when there was no answer at all.
    throw new Error('Cannot reach the server. Check that it is running, then try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `The request failed (HTTP ${response.status}).`);
  return data;
}

export const savedDataApi = {
  listPeople: () => request('/people'),
  addPerson: name => request('/people', 'POST', { name }),
  removePerson: id => request(`/people/${id}`, 'DELETE'),
  listExpenses: () => request('/expenses'),
  addExpense: expense => request('/expenses', 'POST', expense),
  updateExpense: (id, expense) => request(`/expenses/${id}`, 'PUT', expense),
  removeExpense: id => request(`/expenses/${id}`, 'DELETE'),
};
