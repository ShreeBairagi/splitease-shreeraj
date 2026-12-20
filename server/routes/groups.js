// Groups and their members.
// There is deliberately no maximum group size.

import { Router } from 'express';
import { db, saveStore } from '../store.js';
import { cleanName, findGroup, findUser, isValidEmail, logActivity, newId } from '../helpers.js';

const router = Router();

router.post('/groups', (req, res) => {
  const name = cleanName(req.body.name);
  const ownerId = String(req.body.ownerId || '');
  if (!name || !findUser(ownerId)) {
    return res.status(400).json({ error: 'A group name and valid owner are required.' });
  }
  const group = {
    id: newId('g'),
    name,
    startDate: req.body.startDate || '',
    endDate: req.body.endDate || '',
    budget: Math.max(0, Number(req.body.budget) || 0),
    members: [ownerId],
  };
  db.groups.unshift(group);
  logActivity(group.id, `${name} group created`);
  saveStore();
  return res.status(201).json({ group });
});

router.patch('/groups/:groupId', (req, res) => {
  const group = findGroup(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (req.body.name !== undefined) group.name = cleanName(req.body.name) || group.name;
  if (req.body.budget !== undefined) group.budget = Math.max(0, Number(req.body.budget) || 0);
  if (req.body.startDate !== undefined) group.startDate = req.body.startDate;
  if (req.body.endDate !== undefined) group.endDate = req.body.endDate;
  logActivity(group.id, `${group.name} group updated`);
  saveStore();
  return res.json({ group });
});

// Deleting a group also deletes everything that belongs to it.
router.delete('/groups/:groupId', (req, res) => {
  const group = findGroup(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  db.groups = db.groups.filter(item => item.id !== group.id);
  db.expenses = db.expenses.filter(item => item.groupId !== group.id);
  db.activity = db.activity.filter(item => item.groupId !== group.id);
  db.settlements = db.settlements.filter(item => item.groupId !== group.id);
  saveStore();
  return res.json({ deleted: true, groupId: group.id });
});

// Adds a person to the group. No invitation email is sent. If the email already belongs
// to a user, that user is reused instead of creating a duplicate.
router.post('/groups/:groupId/members', (req, res) => {
  const group = findGroup(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const name = cleanName(req.body.name);
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!name || !isValidEmail(email)) {
    return res.status(400).json({ error: 'Enter the member’s name and a valid email.' });
  }
  let user = db.users.find(item => item.email.toLowerCase() === email);
  if (!user) {
    user = { id: newId('u'), name, email, avatarUrl: '', role: 'Member' };
    db.users.push(user);
  }
  if (!group.members.includes(user.id)) {
    group.members.push(user.id);
    logActivity(group.id, `${user.name} added to ${group.name}`);
  }
  saveStore();
  return res.status(201).json({ user, group });
});

router.delete('/groups/:groupId/members/:userId', (req, res) => {
  const group = findGroup(req.params.groupId);
  const userId = req.params.userId;
  if (!group || !group.members.includes(userId)) {
    return res.status(404).json({ error: 'Group member not found.' });
  }
  if (group.members.length === 1) {
    return res.status(409).json({ error: 'A group must have at least one member.' });
  }
  // Removing someone who appears in expenses or settlements would break the balances.
  const hasHistory =
    db.expenses.some(
      item =>
        item.groupId === group.id && (item.paidBy === userId || Object.hasOwn(item.splits || {}, userId)),
    ) || db.settlements.some(item => item.groupId === group.id && (item.from === userId || item.to === userId));
  if (hasHistory) {
    return res.status(409).json({ error: 'This member has expense or settlement history and cannot be removed.' });
  }
  const removedMember = findUser(userId);
  group.members = group.members.filter(id => id !== userId);
  logActivity(group.id, `${removedMember?.name || 'A member'} removed from ${group.name}`);
  saveStore();
  return res.json({ group });
});

export default router;
