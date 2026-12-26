import { request } from './http.js';

export const usersApi = {
  update: (userId, body) => request(`/users/${userId}`, { method: 'PATCH', body }),
};
