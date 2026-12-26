// Express server for the SplitEasy mock API.
// Each feature has its own router in ./routes; the data lives in ./store.js.

import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './store.js';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import groupsRoutes from './routes/groups.js';
import expensesRoutes from './routes/expenses.js';
import settlementsRoutes from './routes/settlements.js';

const app = express();
const port = Number(process.env.PORT || 4300);
const here = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true, storage: 'file-mock' }));
// The React app loads everything in one request and works out balances itself.
app.get('/api/state', (_req, res) => res.json(db));

app.use('/api', authRoutes);
app.use('/api', usersRoutes);
app.use('/api', groupsRoutes);
app.use('/api', expensesRoutes);
app.use('/api', settlementsRoutes);

// In production the same server also serves the built React app.
const distDir = process.env.SPLITEASY_DIST_DIR || path.resolve(here, '../dist');
app.use(express.static(distDir));
app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));

// Vercel imports this file as a serverless function (see api/[...path].js), so only listen locally.
export default app;

if (!process.env.VERCEL) {
  app.listen(port, '0.0.0.0', () => console.log(`SplitEasy API listening at http://localhost:${port}`));
}
