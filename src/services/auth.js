import { request } from './http.js';

export const authApi = {
  demoLogin: userId => request('/auth/demo', { method: 'POST', body: { userId } }),
  login: email => request('/auth/login', { method: 'POST', body: { email } }),
  register: body => request('/auth/register', { method: 'POST', body }),
};
