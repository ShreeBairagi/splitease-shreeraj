// Expenses: add, edit and delete. The split maths lives in shared/splits.js.

import { Router } from 'express';
import { db, saveStore } from '../store.js';
import { cleanName, findById, findGroup, findUser, logActivity, newId } from '../helpers.js';
import { budgetCheck } from '../../shared/budget.js';
import { EXPENSE_CATEGORIES, SPLIT_METHODS, calculateSplits, defaultRules } from '../../shared/splits.js';

const router = Router();

// Dates are stored as "YYYY-MM-DD". (Older saved expenses may still hold "25 Dec"; the app
// reads both.) Returns the date when it is a real calendar day, otherwise ''.
function readIsoDate(value) {
  const text = String(value || '');
  const date = new Date(`${text}T00:00:00Z`);
  const isReal = /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
  return isReal ? text : '';
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const rupees = amount =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount);

// Adds a group-wide "over budget" line to the activity log when the group's spending is above its budget.
function logIfOverBudget(group) {
  const { over, overBy } = budgetCheck(group, db.expenses);
  if (over) logActivity(group.id, `${group.name} is ${rupees(overBy)} over its budget`);
}

// Checks the request body and works out the saved fields for one expense.
// Returns { fields } or { error }. `defaultSplitMethod` is used when the request has none.
function readExpense(body, group, { defaultSplitMethod, fallbackCategory }) {
  const title = cleanName(body.title);
  const amountValue = Number(body.amount);
  const amountPaise = Math.round(amountValue * 100);
  const paidBy = String(body.paidBy || '');
  const memberIds = [
    ...new Set((Array.isArray(body.participants) ? body.participants : []).filter(id => group.members.includes(id))),
  ];

  if (
    !title ||
    !Number.isFinite(amountValue) ||
    !Number.isSafeInteger(amountPaise) ||
    amountPaise <= 0 ||
    !group.members.includes(paidBy) ||
    !memberIds.length
  ) {
    return { error: 'Check the expense name, a positive safe amount, payer, and split members.' };
  }

  const category = String(body.category || fallbackCategory);
  if (!EXPENSE_CATEGORIES.includes(category)) return { error: 'Choose a supported category.' };

  const splitMethod = body.splitMethod === undefined ? defaultSplitMethod : body.splitMethod;
  if (!SPLIT_METHODS.includes(splitMethod)) return { error: 'Choose a supported split method.' };

  const rules = body.rules && typeof body.rules === 'object' ? body.rules : {};
  const result = calculateSplits({ amountPaise, memberIds, splitMethod, rules });
  if (result.error) return { error: result.error };

  const fields = {
    title,
    category,
    amount: amountPaise / 100,
    paidBy,
    splitMethod,
    splits: result.splits,
  };
  // Keep what was typed (rupees, shares or percentages) so editing shows the same numbers again.
  if (splitMethod !== 'Evenly') {
    const starting = defaultRules(splitMethod, amountPaise, memberIds);
    fields.rules = Object.fromEntries(memberIds.map(id => [id, Number(rules[id] ?? starting[id])]));
  }
  const date = readIsoDate(body.date);
  if (date) fields.date = date;
  return { fields };
}

router.post('/expenses', (req, res) => {
  const group = findGroup(String(req.body.groupId || ''));
  if (!group) return res.status(404).json({ error: 'Group not found.' });
  const { fields, error } = readExpense(req.body, group, {
    defaultSplitMethod: 'Evenly',
    fallbackCategory: 'Miscellaneous',
  });
  if (error) return res.status(400).json({ error });

  const expense = {
    id: newId('e'),
    groupId: group.id,
    title: fields.title,
    category: fields.category,
    amount: fields.amount,
    date: fields.date || todayIso(),
    paidBy: fields.paidBy,
    splitMethod: fields.splitMethod,
    splits: fields.splits,
  };
  if (fields.rules) expense.rules = fields.rules;
  db.expenses.unshift(expense);
  const people = Object.keys(fields.splits).length;
  logActivity(
    group.id,
    `${fields.title} (${rupees(fields.amount)}) added by ${findUser(fields.paidBy)?.name || 'a member'}, split among ${people}`,
  );
  logIfOverBudget(group);
  saveStore();
  return res.status(201).json({ expense });
});

router.patch('/expenses/:expenseId', (req, res) => {
  const expense = findById(db.expenses, req.params.expenseId);
  if (!expense) return res.status(404).json({ error: 'Expense not found.' });
  const group = findGroup(expense.groupId);
  const { fields, error } = readExpense(req.body, group, {
    defaultSplitMethod: undefined, // editing must say which method to use
    fallbackCategory: expense.category,
  });
  if (error) return res.status(400).json({ error });

  delete expense.rules; // replaced below when the new method has rules
  Object.assign(expense, fields);
  logActivity(group.id, `${fields.title} updated`);
  logIfOverBudget(group);
  saveStore();
  return res.json({ expense });
});

router.delete('/expenses/:expenseId', (req, res) => {
  const expense = findById(db.expenses, req.params.expenseId);
  if (!expense) return res.status(404).json({ error: 'Expense not found.' });
  db.expenses = db.expenses.filter(item => item.id !== expense.id);
  // Payments made against this expense go with it, so Settle Up has no leftovers.
  db.settlements = db.settlements.filter(item => item.expenseId !== expense.id);
  db.reminders = (db.reminders || []).filter(item => item.payableId !== expense.id);
  logActivity(expense.groupId, `${expense.title} removed`);
  saveStore();
  return res.json({ deleted: true, expenseId: expense.id });
});

export default router;
