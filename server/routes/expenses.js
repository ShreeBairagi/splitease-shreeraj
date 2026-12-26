import { Router } from 'express';
import Expense from '../models/Expense.js';
import Person from '../models/Person.js';

const router = Router();

// Checks what the client sent. Returns { fields } when it is fine, or { error } when it is not.
// Adding and editing both use it, so the rules are written only once.
async function readExpense(body) {
  const description = String(body?.description || '').trim();
  if (!description) return { error: 'Description is required.' };

  const amount = Math.round(Number(body.amount) * 100) / 100; // at most 2 decimals (paise)
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'Amount must be a number above 0.' };

  const paidBy = String(body.paidBy || '').trim();
  const person = await Person.findOne({ name: paidBy });
  if (!person) return { error: 'Paid by must be a person in the list.' };

  const fields = { description, amount, paidBy };
  if (body.date) {
    const date = new Date(body.date);
    if (Number.isNaN(date.getTime())) return { error: 'Date is not valid.' };
    fields.date = date;
  }
  return { fields };
}

// Newest first. Expenses with the same date are ordered by _id, which grows over time.
router.get('/', async (req, res) => {
  const expenses = await Expense.find().sort({ date: -1, _id: -1 });
  res.json(expenses);
});

router.post('/', async (req, res) => {
  const { fields, error } = await readExpense(req.body);
  if (error) return res.status(400).json({ error });

  const expense = await Expense.create(fields);
  res.status(201).json(expense);
});

router.put('/:id', async (req, res) => {
  const existing = await Expense.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Expense not found.' });

  const { fields, error } = await readExpense(req.body);
  if (error) return res.status(400).json({ error });

  existing.set(fields);
  await existing.save();
  res.json(existing);
});

router.delete('/:id', async (req, res) => {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) return res.status(404).json({ error: 'Expense not found.' });

  res.json({ message: 'Expense deleted.' });
});

export default router;
