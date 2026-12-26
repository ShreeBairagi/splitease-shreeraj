// Mock sign-in. There are no passwords yet; this only looks users up or creates them.

import { Router } from 'express';
import { db, saveStore } from '../store.js';
import { cleanName, findUser, isValidEmail, newId } from '../helpers.js';

const router = Router();

const normalizeEmail = value => String(value || '').trim().toLowerCase();

// One-click demo accounts.
router.post('/auth/demo', (req, res) => {
  const user = findUser(req.body.userId);
  if (!user) return res.status(404).json({ error: 'Demo user not found.' });
  return res.json({ user });
});

// Email sign-in for the demo: the account must exist, the password is not checked.
router.post('/auth/login', (req, res) => {
  const email = normalizeEmail(req.body.email);
  const user = db.users.find(item => item.email.toLowerCase() === email);
  if (!user) return res.status(404).json({ error: 'No demo account uses that email. Create an account first.' });
  return res.json({ user });
});

router.post('/auth/register', (req, res) => {
  const name = cleanName(req.body.name);
  const email = normalizeEmail(req.body.email);
  if (!name || !isValidEmail(email)) return res.status(400).json({ error: 'Enter a name and valid email.' });
  if (db.users.some(user => user.email.toLowerCase() === email)) {
    return res.status(409).json({ error: 'That email already has a demo account. Sign in instead.' });
  }
  const user = { id: newId('u'), name, email, avatarUrl: '', role: 'Member' };
  db.users.push(user);
  saveStore();
  return res.status(201).json({ user });
});

export default router;
