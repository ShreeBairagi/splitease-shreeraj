// The mock "database": one JSON file kept in memory and written back after every change.
//
// This is the only file that knows where data lives. When MongoDB is added, replace
// `db` and `saveStore` with Mongoose models and leave the routes' REST contract alone.
//
// Data shape (see README for details):
//   users        { id, name, email, avatarUrl, role }
//   groups       { id, name, startDate, endDate, budget, members: [userId] }
//   expenses     { id, groupId, title, category, amount, date, paidBy, splitMethod, splits: { userId: amount } }
//   settlements  { id, groupId, from, to, amount, date }
//   activity     { id, groupId, text, date, userIds? }   (newest first; userIds = only those people see it)
//   reminders    { id, payableId, from, to, amount, at }   ("ping": the person owed asks for payment)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// Vercel only allows writing to /tmp, so data there resets when the function restarts.
// SPLITEASY_DATA_FILE lets tests and parallel dev runs use their own copy of the data.
const dataFile =
  process.env.SPLITEASY_DATA_FILE ||
  (process.env.VERCEL ? path.join('/tmp', 'spliteasy-mock-db.json') : path.join(here, 'data', 'mock-db.json'));
const seedFile = path.join(here, 'data', 'seed.json');

// Data files saved by older versions used different names; bring them up to date.
function upgradeOldShape(data) {
  if (data.settledPairs && !data.settlements) data.settlements = data.settledPairs;
  delete data.settledPairs;
  data.settlements ??= [];
  data.activity ??= [];
  data.reminders ??= [];
  data.paymentRequests ??= [];
  // Date text is now worked out from startDate and endDate instead of being stored.
  for (const group of data.groups) delete group.dates;
  return data;
}

export function loadStore() {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  if (!fs.existsSync(dataFile)) fs.copyFileSync(seedFile, dataFile);
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    if (
      !parsed ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.groups) ||
      !Array.isArray(parsed.expenses)
    ) {
      throw new Error('Mock data is missing required collections.');
    }
    return upgradeOldShape(parsed);
  } catch (error) {
    // Keep the broken file for inspection and start again from the seed data.
    const backup = `${dataFile}.corrupt-${Date.now()}`;
    fs.renameSync(dataFile, backup);
    fs.copyFileSync(seedFile, dataFile);
    console.error(
      `SplitEasy mock data was invalid and has been backed up to ${path.basename(backup)}. A fresh seed dataset was loaded.`,
      error.message,
    );
    return upgradeOldShape(JSON.parse(fs.readFileSync(dataFile, 'utf8')));
  }
}

export let db = loadStore();

export function saveStore() {
  fs.writeFileSync(dataFile, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
}
