import { request } from './http.js';

// Everything the app shows: { users, groups, expenses, settlements, activity, ... }
export const stateApi = {
  load: () => request('/state'),
};
