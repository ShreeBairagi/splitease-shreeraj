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

export default router;
