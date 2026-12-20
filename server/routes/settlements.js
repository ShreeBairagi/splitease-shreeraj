// Settlements and payment requests. Balances and amounts due are never stored; they are always
// worked out from expenses and settlements (shared/balances.js, shared/payments.js).
//
//   Group settlements   POST /groups/:id/settlements   one payment between two members
//                       POST /groups/:id/settle-all    mark every suggested transfer as paid
//   Payment requests    POST /payment-requests         ask a few people to pay back a shared cost
//   Per-payment         POST /payment-requests/:id/payments   pay part/all, or close it "outside".
//                       :id is a payment request OR a group expense id: every group expense is a
//                       payment request for the members who owe the payer (shared/payments.js).
//
// Every action adds an entry to Recent activity. Group expense payments are logged in the
// expense's group; payment requests belong to no group, so their activity entries have groupId
// null and a `userIds` list of the people involved.

import { Router } from 'express';
import { db, saveStore } from '../store.js';
import { cleanName, findGroup, findUser, logActivity, newId } from '../helpers.js';
import { getGroupBalances } from '../../shared/balances.js';
import { dueFor, findPayable } from '../../shared/payments.js';
import { splitEvenly } from '../../shared/splits.js';

const router = Router();

const rupees = amount =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);
const nameOf = id => findUser(id)?.name || 'A member';
const toPaise = amount => Math.round(Number(amount) * 100);

const transfersFor = group =>
  getGroupBalances({ group, expenses: db.expenses, settlements: db.settlements }).transfers;

// Payment requests were added later, so older data files may not have the list yet.
const requestsList = () => (db.paymentRequests ??= []);
const findRequest = id => requestsList().find(item => item.id === id);

// Activity for something that is not part of a group.
function logRequestActivity(request, text) {
  db.activity.unshift({
    id: newId('a'),
    groupId: null,
    requestId: request.id,
    userIds: Object.keys(request.splits),
    text,
    date: 'Today',
  });
}

// Activity for a payment against a group expense: visible to every member of that group.
function logExpenseActivity(expense, userIds, text) {
  db.activity.unshift({
    id: newId('a'),
    groupId: expense.groupId,
    expenseId: expense.id,
    userIds,
    text,
    date: 'Today',
  });
}

// ---------- group settlements ----------

router.get('/groups/:groupId/transfers', (req, res) => {
  const group = findGroup(req.params.groupId);
  const transfers = group ? transfersFor(group) : [];
  const settled = db.settlements.filter(item => item.groupId === req.params.groupId);
  return res.json({ transfers, settled });
});

router.post('/groups/:groupId/settlements', (req, res) => {
  const group = findGroup(req.params.groupId);
  const from = String(req.body.from || '');
  const to = String(req.body.to || '');
  const amountValue = Number(req.body.amount);
  const amountPaise = Math.round(amountValue * 100);
  const amount = amountPaise / 100;
  if (
    !group ||
    !group.members.includes(from) ||
    !group.members.includes(to) ||
    from === to ||
    !Number.isFinite(amountValue) ||
    !Number.isSafeInteger(amountPaise) ||
    amountPaise <= 0
  ) {
    return res.status(400).json({ error: 'Invalid settlement.' });
  }

  // Only an amount that is still owed can be settled (this also rejects double clicks).
  const transfer = transfersFor(group).find(item => item.from === from && item.to === to);
  if (!transfer || amount > transfer.amount) {
    return res.status(409).json({ error: 'That settlement amount is no longer outstanding.' });
  }

  const settlement = { id: newId('s'), groupId: group.id, from, to, amount, date: 'Today' };
  db.settlements.push(settlement);
  logActivity(group.id, `${nameOf(from)} paid ${nameOf(to)} ${rupees(amount)}`, [from, to]);
  saveStore();
  return res.status(201).json({ settlement, transfers: transfersFor(group) });
});

// "Mark as Settled": records the group's remaining suggested transfers as paid in one go.
// Body { memberId } (optional) limits it to the transfers that person pays or receives.
router.post('/groups/:groupId/settle-all', (req, res) => {
  const group = findGroup(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const memberId = req.body?.memberId ? String(req.body.memberId) : '';
  const transfers = transfersFor(group).filter(
    item => !memberId || item.from === memberId || item.to === memberId,
  );
  if (!transfers.length) return res.status(409).json({ error: 'Nothing is left to settle.' });

  const settlements = transfers.map(transfer => ({
    id: newId('s'),
    groupId: group.id,
    ...transfer,
    date: 'Today',
  }));
  db.settlements.push(...settlements);
  const total = settlements.reduce((sum, item) => sum + toPaise(item.amount), 0) / 100;
  logActivity(group.id, `${group.name} settled: ${settlements.length} transfers, ${rupees(total)} in total`);
  saveStore();
  return res.status(201).json({ settlements, transfers: transfersFor(group) });
});

// ---------- payment requests ----------

// Body: { title, amount, paidBy, participants: [userId] }. Always split evenly.
router.post('/payment-requests', (req, res) => {
  const title = cleanName(req.body.title);
  const amount = toPaise(req.body.amount) / 100;
  const paidBy = String(req.body.paidBy || '');
  const participants = [...new Set((req.body.participants || []).map(String))];
  if (!participants.includes(paidBy)) participants.push(paidBy);

  const valid =
    title &&
    Number.isFinite(amount) &&
    amount > 0 &&
    amount <= 10000000 &&
    participants.length >= 2 &&
    participants.every(id => findUser(id));
  if (!valid) return res.status(400).json({ error: 'Invalid payment request.' });

  const request = {
    id: newId('pr'),
    title,
    amount,
    date: 'Today',
    paidBy,
    splitMethod: 'Evenly',
    splits: splitEvenly(amount, participants),
  };
  requestsList().push(request);
  logRequestActivity(request, `${nameOf(paidBy)} requested payment for ${title}`);
  saveStore();
  return res.status(201).json({ request });
});

// Body: { from, amount, method }. method is 'app' (default) or 'outside'.
// 'outside' closes the member's whole remaining balance without moving money in the app.
router.post('/payment-requests/:requestId/payments', (req, res) => {
  const found = findPayable(req.params.requestId, { expenses: db.expenses, paymentRequests: requestsList() });
  if (!found) return res.status(404).json({ error: 'Payment request not found.' });
  const { payable, kind } = found;

  const from = String(req.body.from || '');
  const method = req.body.method === 'outside' ? 'outside' : 'app';
  const due = dueFor(payable, from, db);
  if (!payable.splits[from] || from === payable.paidBy) {
    return res.status(400).json({ error: 'That person does not owe anything on this payment.' });
  }
  const amountValue = method === 'outside' ? due : Number(req.body.amount);
  const amountPaise = Math.round(amountValue * 100);
  if (!Number.isFinite(amountValue) || !Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
    return res.status(400).json({ error: 'Invalid payment amount.' });
  }
  if (amountPaise > toPaise(due)) {
    return res.status(409).json({ error: 'That is more than is still due on this payment.' });
  }

  const amount = amountPaise / 100;
  const payment = {
    id: newId('s'),
    groupId: kind === 'expense' ? payable.groupId : null,
    ...(kind === 'expense' ? { expenseId: payable.id } : { requestId: payable.id }),
    from,
    to: payable.paidBy,
    amount,
    date: 'Today',
    method,
  };
  db.settlements.push(payment);

  const remaining = (toPaise(due) - amountPaise) / 100;
  const text =
    method === 'outside'
      ? `${nameOf(payable.paidBy)} marked ${nameOf(from)}'s ${rupees(amount)} for ${payable.title} as settled outside SplitEasy`
      : `${nameOf(from)} paid ${rupees(amount)} to ${nameOf(payable.paidBy)} for ${payable.title}` +
        (remaining === 0 ? ' (paid in full)' : ` (${rupees(remaining)} left)`);
  if (kind === 'expense') logExpenseActivity(payable, [from, payable.paidBy], text);
  else logRequestActivity(payable, text);
  saveStore();
  return res.status(201).json({ payment, remaining });
});

// "Ping": the person who is owed asks one member to pay. Body: { from, to }.
// `from` must be the payer of the expense, `to` a member who still owes something on it.
// One reminder per person per payment per day. (A real backend would also send a notification.)
router.post('/payment-requests/:requestId/remind', (req, res) => {
  const found = findPayable(req.params.requestId, { expenses: db.expenses, paymentRequests: requestsList() });
  if (!found) return res.status(404).json({ error: 'Payment request not found.' });
  const { payable, kind } = found;
  const from = String(req.body.from || '');
  const to = String(req.body.to || '');
  if (from !== payable.paidBy) return res.status(400).json({ error: 'Only the person who paid can send a reminder.' });
  const due = dueFor(payable, to, db);
  if (due <= 0) return res.status(409).json({ error: 'That person has nothing left to pay on this.' });

  db.reminders ??= [];
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const recent = db.reminders.find(
    item => item.payableId === payable.id && item.to === to && Date.parse(item.at) > dayAgo,
  );
  if (recent) return res.status(409).json({ error: `${nameOf(to)} was already reminded today.` });

  const reminder = { id: newId('r'), payableId: payable.id, from, to, amount: due, at: new Date().toISOString() };
  db.reminders.push(reminder);
  const text = `${nameOf(from)} reminded ${nameOf(to)} to pay ${rupees(due)} for ${payable.title}`;
  if (kind === 'expense') logExpenseActivity(payable, [from, to], text);
  else db.activity.unshift({ id: newId('a'), groupId: null, requestId: payable.id, userIds: [from, to], text, date: 'Today' });
  saveStore();
  return res.status(201).json({ reminder });
});

export default router;
