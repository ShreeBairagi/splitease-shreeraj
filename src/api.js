const request = async (path, options = {}) => {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const responseText = await response.text();
  let data;
  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    const preview = responseText.replace(/\\s+/g, ' ').slice(0, 180);
    throw new Error(`API returned a non-JSON response (HTTP ${response.status}). ${preview || 'Empty response'}`);
  }
  if (!response.ok) throw new Error(data.error || `The request could not be completed (HTTP ${response.status}).`);
  return data;
};

export const api = {
  state: () => request('/state'),
  demoLogin: userId => request('/auth/demo', { method: 'POST', body: { userId } }),
  register: body => request('/auth/register', { method: 'POST', body }),
  createGroup: body => request('/groups', { method: 'POST', body }),
  updateGroup: (id, body) => request(`/groups/${id}`, { method: 'PATCH', body }),
  deleteGroup: id => request(`/groups/${id}`, { method: 'DELETE' }),
  addMember: (id, body) => request(`/groups/${id}/members`, { method: 'POST', body }),
  removeMember: (groupId, userId) => request(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
  addExpense: body => request('/expenses', { method: 'POST', body }),
  updateExpense: (id, body) => request(`/expenses/${id}`, { method: 'PATCH', body }),
  deleteExpense: id => request(`/expenses/${id}`, { method: 'DELETE' }),
  settle: (id, body) => request(`/groups/${id}/settlements`, { method: 'POST', body }),
  updateUser: (id, body) => request(`/users/${id}`, { method: 'PATCH', body }),
};
