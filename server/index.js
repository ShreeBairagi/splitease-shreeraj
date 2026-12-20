import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, saveStore } from './store.js';

const app = express();
const port = Number(process.env.PORT || 4300);
const here = path.dirname(fileURLToPath(import.meta.url));
app.use(cors());
app.use(express.json());

const cleanName = value => String(value || '').trim().replace(/\s+/g, ' ').slice(0, 60);
const byId = (items, id) => items.find(item => item.id === id);
const groupById = id => byId(db.groups, id);

function outstandingTransfers(groupId) {
  const group = groupById(groupId);
  if (!group) return [];
  const net = Object.fromEntries(group.members.map(id => [id, 0]));
  for (const expense of db.expenses.filter(item => item.groupId === groupId)) {
    if (net[expense.paidBy] !== undefined) net[expense.paidBy] += Number(expense.amount);
    for (const [userId, amount] of Object.entries(expense.splits || {})) {
      if (net[userId] !== undefined) net[userId] -= Number(amount);
    }
  }
  for (const settlement of db.settledPairs.filter(item => item.groupId === groupId)) {
    if (net[settlement.from] !== undefined) net[settlement.from] += Number(settlement.amount);
    if (net[settlement.to] !== undefined) net[settlement.to] -= Number(settlement.amount);
  }
  const debtors = Object.entries(net).filter(([, amount]) => amount < -0.01).map(([id, amount]) => ({ id, amount: -amount }));
  const creditors = Object.entries(net).filter(([, amount]) => amount > 0.01).map(([id, amount]) => ({ id, amount })).sort((a, b) => a.amount - b.amount || a.id.localeCompare(b.id));
  const transfers = [];
  while (debtors.length && creditors.length) {
    const debtor = debtors[0], creditor = creditors[0];
    const amount = Math.round(Math.min(debtor.amount, creditor.amount) * 100) / 100;
    if (amount > 0) transfers.push({ from: debtor.id, to: creditor.id, amount });
    debtor.amount -= amount;
    creditor.amount -= amount;
    if (debtor.amount < 0.01) debtors.shift();
    if (creditor.amount < 0.01) creditors.shift();
  }
  return transfers;
}

app.get('/api/health', (_req, res) => res.json({ ok: true, storage: 'file-mock' }));
app.get('/api/state', (_req, res) => res.json(db));

app.post('/api/auth/demo', (req, res) => {
  const user = byId(db.users, req.body.userId);
  if (!user) return res.status(404).json({ error: 'Demo user not found.' });
  return res.json({ user });
});

app.post('/api/auth/register', (req, res) => {
  const name = cleanName(req.body.name);
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter a name and valid email.' });
  if (db.users.some(user => user.email.toLowerCase() === email)) return res.status(409).json({ error: 'That email already has a demo account. Sign in instead.' });
  const user = { id: `u-${crypto.randomUUID()}`, name, email, avatarUrl: '', role: 'Member' };
  db.users.push(user);
  saveStore();
  res.status(201).json({ user });
});

app.post('/api/groups', (req, res) => {
  const name = cleanName(req.body.name);
  const ownerId = String(req.body.ownerId || '');
  if (!name || !byId(db.users, ownerId)) return res.status(400).json({ error: 'A group name and valid owner are required.' });
  const group = { id: `g-${crypto.randomUUID()}`, name, startDate: req.body.startDate || '', endDate: req.body.endDate || '', dates: req.body.dates || 'Dates to be decided', budget: Math.max(0, Number(req.body.budget) || 0), members: [ownerId] };
  db.groups.unshift(group);
  db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: group.id, text: `${name} group created`, date: 'Today' });
  saveStore();
  res.status(201).json({ group });
});

app.patch('/api/groups/:groupId', (req, res) => {
  const group = groupById(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  if (req.body.name !== undefined) group.name = cleanName(req.body.name) || group.name;
  if (req.body.budget !== undefined) group.budget = Math.max(0, Number(req.body.budget) || 0);
  if (req.body.startDate !== undefined) group.startDate = req.body.startDate;
  if (req.body.endDate !== undefined) group.endDate = req.body.endDate;
  if (req.body.dates !== undefined) group.dates = req.body.dates;
  db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: group.id, text: `${group.name} group updated`, date: 'Today' });
  saveStore();
  res.json({ group });
});

app.delete('/api/groups/:groupId', (req, res) => {
  const group = groupById(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  db.groups = db.groups.filter(item => item.id !== group.id);
  db.expenses = db.expenses.filter(item => item.groupId !== group.id);
  db.activity = db.activity.filter(item => item.groupId !== group.id);
  db.settledPairs = db.settledPairs.filter(item => item.groupId !== group.id);
  saveStore();
  res.json({ deleted: true, groupId: group.id });
});

app.post('/api/groups/:groupId/members', (req, res) => {
  const group = groupById(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const name = cleanName(req.body.name);
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter the member’s name and a valid email.' });
  let user = db.users.find(item => item.email.toLowerCase() === email);
  if (!user) {
    user = { id: `u-${crypto.randomUUID()}`, name, email, avatarUrl: '', role: 'Member' };
    db.users.push(user);
  }
  if (!group.members.includes(user.id)) {
    group.members.push(user.id);
    db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: group.id, text: `${user.name} added to ${group.name}`, date: 'Today' });
  }
  saveStore();
  res.status(201).json({ user, group });
});

app.post('/api/expenses', (req, res) => {
  const group = groupById(String(req.body.groupId || ''));
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const title = cleanName(req.body.title);
  const amountValue = Number(req.body.amount);
  const amountCents = Math.round(amountValue * 100);
  const amount = amountCents / 100;
  const paidBy = String(req.body.paidBy || '');
  const participants = [...new Set((req.body.participants || []).filter(id => group.members.includes(id)))];
  if (!title || !Number.isFinite(amountValue) || !Number.isSafeInteger(amountCents) || amountCents <= 0 || !group.members.includes(paidBy) || !participants.length) return res.status(400).json({ error: 'Check the expense name, a positive safe amount, payer, and split members.' });
  const methods = ['Evenly', 'Exact', 'Shares', 'Percent'];
  if (req.body.splitMethod !== undefined && !methods.includes(req.body.splitMethod)) return res.status(400).json({ error: 'Choose a supported split method.' });
  const splitMethod = req.body.splitMethod || 'Evenly';
  const rules = req.body.rules && typeof req.body.rules === 'object' ? req.body.rules : {};
  const raw = Object.fromEntries(participants.map(id => [id, splitMethod === 'Evenly' ? 1 : Number(rules[id] ?? (splitMethod === 'Exact' ? amount / participants.length : splitMethod === 'Percent' ? 100 / participants.length : 1))]));
  const ruleSum = Object.values(raw).reduce((sum, value) => sum + value, 0);
  if (Object.values(raw).some(value => !Number.isFinite(value) || value < 0)) return res.status(400).json({ error: 'Split amounts and weights must be zero or greater.' });
  if (splitMethod === 'Exact' && rawToCents(raw).reduce((sum, value) => sum + value, 0) !== amountCents) return res.status(400).json({ error: 'Exact split amounts must add up to the expense total in paise.' });
  if (splitMethod === 'Percent' && Math.abs(ruleSum - 100) > 0.001) return res.status(400).json({ error: 'Percent splits must add up to 100%.' });
  if ((splitMethod === 'Shares' || splitMethod === 'Percent') && ruleSum <= 0) return res.status(400).json({ error: 'Split weights must add up to more than zero.' });
  const splits = {};
  if (splitMethod === 'Exact') participants.forEach((id, index) => { splits[id] = rawToCents(raw)[index] / 100; });
  else Object.assign(splits, allocateCents(amountCents, participants, raw, splitMethod === 'Evenly' ? participants.length : ruleSum));
  const expense = { id: `e-${crypto.randomUUID()}`, groupId: group.id, title, category: String(req.body.category || 'Miscellaneous'), amount, date: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date()), paidBy, splitMethod, splits };
  db.expenses.unshift(expense);
  db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: group.id, text: `${title} added by ${byId(db.users, paidBy)?.name || 'a member'}`, date: 'Today' });
  saveStore();
  res.status(201).json({ expense });
});

app.patch('/api/expenses/:expenseId', (req, res) => {
  const expense = byId(db.expenses, req.params.expenseId);
  if (!expense) return res.status(404).json({ error: 'Expense not found.' });
  const group = groupById(expense.groupId);
  const title = cleanName(req.body.title);
  const amountValue = Number(req.body.amount), amountCents = Math.round(amountValue * 100), amount = amountCents / 100;
  const paidBy = String(req.body.paidBy || '');
  const participants = [...new Set((req.body.participants || []).filter(id => group.members.includes(id)))];
  if (!title || !Number.isFinite(amountValue) || !Number.isSafeInteger(amountCents) || amountCents <= 0 || !group.members.includes(paidBy) || !participants.length) return res.status(400).json({ error: 'Check the expense name, a positive safe amount, payer, and split members.' });
  const methods = ['Evenly', 'Exact', 'Shares', 'Percent'];
  if (!methods.includes(req.body.splitMethod)) return res.status(400).json({ error: 'Choose a supported split method.' });
  const splitMethod = req.body.splitMethod;
  const rules = req.body.rules && typeof req.body.rules === 'object' ? req.body.rules : {};
  const raw = Object.fromEntries(participants.map(id => [id, splitMethod === 'Evenly' ? 1 : Number(rules[id] ?? (splitMethod === 'Exact' ? amount / participants.length : splitMethod === 'Percent' ? 100 / participants.length : 1))]));
  const ruleSum = Object.values(raw).reduce((sum, value) => sum + value, 0);
  if (Object.values(raw).some(value => !Number.isFinite(value) || value < 0)) return res.status(400).json({ error: 'Split amounts and weights must be zero or greater.' });
  if (splitMethod === 'Exact' && rawToCents(raw).reduce((sum, value) => sum + value, 0) !== amountCents) return res.status(400).json({ error: 'Exact split amounts must add up to the expense total in paise.' });
  if (splitMethod === 'Percent' && Math.abs(ruleSum - 100) > 0.001) return res.status(400).json({ error: 'Percent splits must add up to 100%.' });
  if ((splitMethod === 'Shares' || splitMethod === 'Percent') && ruleSum <= 0) return res.status(400).json({ error: 'Split weights must add up to more than zero.' });
  const splits = splitMethod === 'Exact' ? Object.fromEntries(participants.map((id, index) => [id, rawToCents(raw)[index] / 100])) : allocateCents(amountCents, participants, raw, splitMethod === 'Evenly' ? participants.length : ruleSum);
  Object.assign(expense, { title, amount, category: String(req.body.category || expense.category), paidBy, splitMethod, splits });
  db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: group.id, text: `${title} updated`, date: 'Today' });
  saveStore();
  res.json({ expense });
});

app.delete('/api/expenses/:expenseId', (req, res) => {
  const expense = byId(db.expenses, req.params.expenseId);
  if (!expense) return res.status(404).json({ error: 'Expense not found.' });
  db.expenses = db.expenses.filter(item => item.id !== expense.id);
  db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: expense.groupId, text: `${expense.title} removed`, date: 'Today' });
  saveStore();
  res.json({ deleted: true, expenseId: expense.id });
});

app.delete('/api/groups/:groupId/members/:userId', (req, res) => {
  const group = groupById(req.params.groupId), userId = req.params.userId;
  if (!group || !group.members.includes(userId)) return res.status(404).json({ error: 'Group member not found.' });
  if (group.members.length === 1) return res.status(409).json({ error: 'A group must have at least one member.' });
  const hasHistory = db.expenses.some(item => item.groupId === group.id && (item.paidBy === userId || Object.hasOwn(item.splits || {}, userId))) || db.settledPairs.some(item => item.groupId === group.id && (item.from === userId || item.to === userId));
  if (hasHistory) return res.status(409).json({ error: 'This member has expense or settlement history and cannot be removed.' });
  const removedMember = byId(db.users, userId);
  group.members = group.members.filter(id => id !== userId);
  db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: group.id, text: `${removedMember?.name || 'A member'} removed from ${group.name}`, date: 'Today' });
  saveStore();
  res.json({ group });
});

function rawToCents(raw) { return Object.values(raw).map(value => Math.round(value * 100)); }
function allocateCents(totalCents, participants, weights, weightTotal) {
  const shares = participants.map(id => {
    const exact = totalCents * weights[id] / weightTotal;
    return { id, cents: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });
  let remaining = totalCents - shares.reduce((sum, share) => sum + share.cents, 0);
  [...shares].sort((a, b) => b.remainder - a.remainder || a.id.localeCompare(b.id)).slice(0, remaining).forEach(share => { share.cents += 1; });
  return Object.fromEntries(shares.map(({ id, cents }) => [id, cents / 100]));
}

app.get('/api/groups/:groupId/transfers', (req, res) => {
  const transfers = outstandingTransfers(req.params.groupId);
  const settled = db.settledPairs.filter(item => item.groupId === req.params.groupId);
  res.json({ transfers, settled });
});

app.post('/api/groups/:groupId/settlements', (req, res) => {
  const group = groupById(req.params.groupId);
  const from = String(req.body.from || ''), to = String(req.body.to || ''), amountValue = Number(req.body.amount);
  const amountCents = Math.round(amountValue * 100), amount = amountCents / 100;
  if (!group || !group.members.includes(from) || !group.members.includes(to) || from === to || !Number.isFinite(amountValue) || !Number.isSafeInteger(amountCents) || amountCents <= 0) return res.status(400).json({ error: 'Invalid settlement.' });
  const transfer = outstandingTransfers(group.id).find(item => item.from === from && item.to === to);
  if (!transfer || amount > transfer.amount) return res.status(409).json({ error: 'That settlement amount is no longer outstanding.' });
  const settlement = { id: `s-${crypto.randomUUID()}`, groupId: group.id, from, to, amount: Math.round(amount * 100) / 100, date: 'Today' };
  db.settledPairs.push(settlement);
  db.activity.unshift({ id: `a-${crypto.randomUUID()}`, groupId: group.id, text: `${byId(db.users, from)?.name || 'A member'} settled ${byId(db.users, to)?.name || 'a member'}`, date: 'Today' });
  saveStore();
  res.status(201).json({ settlement, transfers: outstandingTransfers(group.id) });
});

app.patch('/api/users/:userId', (req, res) => {
  const user = byId(db.users, req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (req.body.name !== undefined) user.name = cleanName(req.body.name) || user.name;
  if (req.body.avatarUrl !== undefined) user.avatarUrl = String(req.body.avatarUrl || '').trim();
  saveStore();
  res.json({ user });
});

app.use(express.static(path.resolve(here, '../dist')));
app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.resolve(here, '../dist/index.html')));
export default app;

if (!process.env.VERCEL) {
  app.listen(port, '0.0.0.0', () => console.log(`SplitEasy API listening at http://localhost:${port}`));
}
