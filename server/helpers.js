// Small helpers shared by the route files.

import { randomUUID } from 'node:crypto';
import { db } from './store.js';

// Trims, collapses repeated spaces and limits length of a user-typed name.
export const cleanName = value => String(value || '').trim().replace(/\s+/g, ' ').slice(0, 60);

export const isValidEmail = email => /^\S+@\S+\.\S+$/.test(email);

export const newId = prefix => `${prefix}-${randomUUID()}`;

export const findById = (items, id) => items.find(item => item.id === id);
export const findGroup = id => findById(db.groups, id);
export const findUser = id => findById(db.users, id);

// Adds an entry to the top of Recent activity. Without `userIds` the whole group sees it
// ("Cloth added"); with `userIds` only those people do (a payment or reminder between two members).
export function logActivity(groupId, text, userIds) {
  db.activity.unshift({ id: newId('a'), groupId, text, date: 'Today', ...(userIds ? { userIds } : {}) });
}
