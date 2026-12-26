import { Router } from 'express';
import Expense from '../models/Expense.js';
import Person from '../models/Person.js';

const router = Router();

router.get('/', async (req, res) => {
  const people = await Person.find();
  res.json(people);
});

router.post('/', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Name is required.' });

  const existing = await Person.findOne({ name });
  if (existing) return res.status(400).json({ error: 'That person already exists.' });

  const person = await Person.create({ name });
  res.status(201).json(person);
});

router.delete('/:id', async (req, res) => {
  const person = await Person.findByIdAndDelete(req.params.id);
  if (!person) return res.status(404).json({ error: 'Person not found.' });

  // Their expenses go too, so no expense is left with an unknown payer.
  await Expense.deleteMany({ paidBy: person.name });
  res.json({ message: 'Person and their expenses deleted.' });
});

export default router;
