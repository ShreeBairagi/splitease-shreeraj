import { request } from './http.js';

export const groupsApi = {
  create: body => request('/groups', { method: 'POST', body }),
  update: (groupId, body) => request(`/groups/${groupId}`, { method: 'PATCH', body }),
  remove: groupId => request(`/groups/${groupId}`, { method: 'DELETE' }),
  addMember: (groupId, body) => request(`/groups/${groupId}/members`, { method: 'POST', body }),
  removeMember: (groupId, userId) => request(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
};
