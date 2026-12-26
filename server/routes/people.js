import { Router } from 'express';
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

  res.json({ message: 'Person deleted.' });
});

export default router;
