import app from '../mock-server/index.js';

// Vercel runs the whole Express app as one serverless function. vercel.json sends every /api/...
// request here, so addresses with several parts (/api/groups/g-1/members) reach Express too.
export default app;
