import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataFile = process.env.VERCEL ? path.join('/tmp', 'spliteasy-mock-db.json') : path.join(here, 'data', 'mock-db.json');
const seedFile = path.join(here, 'data', 'seed.json');

export function loadStore() {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  if (!fs.existsSync(dataFile)) fs.copyFileSync(seedFile, dataFile);
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.groups) || !Array.isArray(parsed.expenses)) throw new Error('Mock data is missing required collections.');
    return parsed;
  } catch (error) {
    const backup = `${dataFile}.corrupt-${Date.now()}`;
    fs.renameSync(dataFile, backup);
    fs.copyFileSync(seedFile, dataFile);
    console.error(`SplitEasy mock data was invalid and has been backed up to ${path.basename(backup)}. A fresh seed dataset was loaded.`, error.message);
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  }
}

export let db = loadStore();
export function saveStore() {
  fs.writeFileSync(dataFile, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
}
