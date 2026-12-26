// Tests all seven routes against the running server: npm run test:routes
// It adds its own person and expense, then deletes them, so your data is not changed.

const API = 'http://localhost:5001/api';
const name = `Route test ${Date.now()}`;
let failed = 0;

async function check(label, method, path, body, expected) {
  const response = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const ok = response.status === expected;
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${method.padEnd(6)} ${label} -> ${response.status} (expected ${expected})`);
  return response.json();
}

try {
  const person = await check('add a person', 'POST', '/people', { name }, 201);
  await check('same person again', 'POST', '/people', { name }, 400);
  await check('list people', 'GET', '/people', undefined, 200);

  const taxi = { description: 'Taxi', amount: 200, paidBy: name };
  const expense = await check('add an expense', 'POST', '/expenses', taxi, 201);
  await check('no description', 'POST', '/expenses', { ...taxi, description: '' }, 400);
  await check('amount is 0', 'POST', '/expenses', { ...taxi, amount: 0 }, 400);
  await check('unknown person', 'POST', '/expenses', { ...taxi, paidBy: `${name} x` }, 400);
  await check('list expenses', 'GET', '/expenses', undefined, 200);
  await check('edit the expense', 'PUT', `/expenses/${expense._id}`, { ...taxi, amount: 250 }, 200);
  await check('delete the expense', 'DELETE', `/expenses/${expense._id}`, undefined, 200);
  await check('delete it again', 'DELETE', `/expenses/${expense._id}`, undefined, 404);

  const second = await check('add another expense', 'POST', '/expenses', taxi, 201);
  await check('delete the person', 'DELETE', `/people/${person._id}`, undefined, 200);
  await check('their expense is gone', 'DELETE', `/expenses/${second._id}`, undefined, 404);
  await check('delete person again', 'DELETE', `/people/${person._id}`, undefined, 404);

  console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
} catch (error) {
  failed += 1;
  console.error('Could not finish. Is the server running (npm run dev)?', error.message);
}
process.exitCode = failed ? 1 : 0;
