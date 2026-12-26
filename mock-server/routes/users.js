// Profile edits. Email is the account id and cannot be changed.

import { Router } from 'express';
import { saveStore } from '../store.js';
import { cleanName, findUser } from '../helpers.js';

const router = Router();

// An avatar is either empty, a web address, or one of the bundled images.
const isValidAvatarUrl = value => value === '' || /^https?:\/\/\S+$/i.test(value) || /^assets\/[\w.-]+$/.test(value);

router.patch('/users/:userId', (req, res) => {
  const user = findUser(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  if (req.body.name !== undefined) {
    const name = cleanName(req.body.name);
    if (!name) return res.status(400).json({ error: 'Display name cannot be empty.' });
    user.name = name;
  }
  if (req.body.avatarUrl !== undefined) {
    const avatarUrl = String(req.body.avatarUrl || '').trim();
    if (!isValidAvatarUrl(avatarUrl)) return res.status(400).json({ error: 'Enter a valid image URL (https://...).' });
    user.avatarUrl = avatarUrl;
  }
  saveStore();
  return res.json({ user });
});

export default router;
