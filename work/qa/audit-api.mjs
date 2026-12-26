import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();
// The audit works on its own copy of the seed data, so it never touches mock-server/data/mock-db.json.
const dbPath = path.join(root, 'work', 'qa', 'audit-db.json');
await fs.copyFile(path.join(root, 'mock-server', 'data', 'seed.json'), dbPath);
const port = 4021;
const api = `http://127.0.0.1:${port}/api`;
const results = [];
let serverProcess;
let persistenceProcess;
let malformedProcess;
const check = (name, ok, details = '') => results.push({ name, status: ok ? 'PASS' : 'FAIL', details });
const call = async (route, method = 'GET', body) => {
  const response = await fetch(`${api}${route}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 160) }; }
  return { status: response.status, data };
};
const createGroup = async (name, ownerId) => (await call('/groups', 'POST', { name, ownerId, budget: 50000 })).data.group;
const addExpense = async ({ groupId, title = 'Audit expense', amount, paidBy, participants, splitMethod = 'Evenly', rules = {} }) => call('/expenses', 'POST', { groupId, title, amount, paidBy, participants, splitMethod, rules });
// The server imports ../../shared from routes/, so a copy of mock-server/ needs shared/ beside it.
const qaDir = path.join(root, 'work', 'qa');
const copyServer = async destination => {
  await fs.rm(destination, { recursive: true, force: true });
  await fs.cp(path.join(root, 'mock-server'), destination, { recursive: true });
  await fs.cp(path.join(root, 'shared'), path.join(qaDir, 'shared'), { recursive: true });
};
const idSet = list => list.map(item => `${item.from}->${item.to}:${item.amount.toFixed(2)}`).sort().join('|');

try {
  serverProcess = spawn(process.execPath, ['mock-server/index.js'], { cwd: root, env: { ...process.env, PORT: String(port), SPLITEASY_DATA_FILE: dbPath }, stdio: ['ignore','pipe','pipe'] });
  let serverOutput = '';
  serverProcess.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
  serverProcess.stderr.on('data', chunk => { serverOutput += chunk.toString(); });
  let healthy = false;
  for (let attempt = 0; attempt < 30; attempt++) {
    try { const response = await fetch(`${api}/health`); if (response.ok) { healthy = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!healthy) throw new Error(`Isolated API server did not start. ${serverOutput}`);
  const health = await call('/health');
  check('API health endpoint', health.status === 200 && health.data.ok === true, JSON.stringify(health.data));
  const initial = (await call('/state')).data;
  const [riya, aman, karan, neha] = ['riya@example.com','aman@example.com','karan@example.com','neha@example.com'].map(email => initial.users.find(user => user.email === email));
  const goaExpenses = initial.expenses.filter(item => item.groupId === 'g-goa');
  const seedTotal = goaExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const seedShares = goaExpenses.reduce((sum, item) => sum + Object.values(item.splits || {}).reduce((part, value) => part + Number(value || 0), 0), 0);
  check('Seed expense total and split shares', seedTotal === 24500 && seedShares === 24500, `payments=${seedTotal}; shares=${seedShares}`);

  const missingGroup = await call('/groups', 'POST', { name: '', ownerId: riya.id });
  check('Reject missing/whitespace group name', missingGroup.status === 400, `status=${missingGroup.status}`);
  const group = await createGroup(`Audit trip ${'x'.repeat(80)}`, riya.id);
  check('Create group with long name', Boolean(group?.id) && group.name.length <= 60, `storedLength=${group?.name?.length}`);
  for (const user of [aman, karan, neha]) await call(`/groups/${group.id}/members`, 'POST', { name: user.name, email: user.email });
  const beforeDuplicate = (await call('/state')).data.groups.find(item => item.id === group.id).members.length;
  const duplicate = await call(`/groups/${group.id}/members`, 'POST', { name: aman.name, email: aman.email.toUpperCase() });
  const afterDuplicate = (await call('/state')).data.groups.find(item => item.id === group.id).members.length;
  check('Duplicate member does not duplicate group membership', duplicate.status === 201 && beforeDuplicate === 4 && afterDuplicate === 4, `members ${beforeDuplicate} -> ${afterDuplicate}`);
  const invalidMember = await call(`/groups/${group.id}/members`, 'POST', { name: 'Bad Email', email: 'invalid' });
  check('Reject invalid member email', invalidMember.status === 400, `status=${invalidMember.status}`);
  const newMember = await call(`/groups/${group.id}/members`, 'POST', { name: 'Audit Fifth', email: 'audit-fifth@example.com' });
  check('Add a new group member', newMember.status === 201 && newMember.data.group.members.length === 5, `status=${newMember.status}; members=${newMember.data.group?.members?.length}`);
  const persistedFile = JSON.parse(await fs.readFile(dbPath, 'utf8'));
  check('API writes new membership to the JSON data file', persistedFile.groups.some(item => item.id === group.id && item.members.length === 5) && persistedFile.users.some(item => item.email === 'audit-fifth@example.com'), 'group and user found in the data file');
  const restartCopy = path.join(root, 'work', 'qa', 'restart-copy');
  await copyServer(restartCopy);
  await fs.copyFile(dbPath, path.join(restartCopy, 'data', 'mock-db.json'));
  persistenceProcess = spawn(process.execPath, ['index.js'], { cwd: restartCopy, env: { ...process.env, PORT: '4022' }, stdio: 'ignore' });
  let restartState;
  for (let attempt = 0; attempt < 30; attempt++) {
    try { const response = await fetch('http://127.0.0.1:4022/api/state'); if (response.ok) { restartState = await response.json(); break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  check('Membership survives a fresh API process reading the same JSON store', restartState?.groups.some(item => item.id === group.id && item.members.length === 5) === true, `reloaded=${Boolean(restartState)}`);
  persistenceProcess.kill('SIGTERM'); persistenceProcess = undefined;

  const members = [riya.id, aman.id, karan.id, neha.id];
  const two = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0, 2) });
  check('Equal split across two participants', two.status === 201 && two.data.expense.splits[riya.id] === 50 && two.data.expense.splits[aman.id] === 50, JSON.stringify(two.data.expense?.splits));
  const three = await addExpense({ groupId: group.id, amount: 100, paidBy: aman.id, participants: members.slice(0, 3) });
  const threeTotal = Object.values(three.data.expense?.splits || {}).reduce((a,b) => a+b, 0);
  check('Equal split across three participants balances cents', three.status === 201 && threeTotal === 100 && three.data.expense.splits[aman.id] === 33.34, JSON.stringify(three.data.expense?.splits));
  const fourDecimal = await addExpense({ groupId: group.id, amount: 10, paidBy: karan.id, participants: members });
  const fourTotal = Object.values(fourDecimal.data.expense?.splits || {}).reduce((a,b) => a+b, 0);
  check('Equal decimal split across four participants conserves amount', fourDecimal.status === 201 && Math.abs(fourTotal - 10) < 1e-9, JSON.stringify(fourDecimal.data.expense?.splits));
  const single = await addExpense({ groupId: group.id, amount: 12.34, paidBy: neha.id, participants: [neha.id] });
  check('Single participant split', single.status === 201 && single.data.expense.splits[neha.id] === 12.34, JSON.stringify(single.data.expense?.splits));
  const payerExcluded = await addExpense({ groupId: group.id, amount: 20, paidBy: riya.id, participants: [aman.id, karan.id] });
  check('Payer may be excluded from participants', payerExcluded.status === 201 && !Object.hasOwn(payerExcluded.data.expense.splits, riya.id), `status=${payerExcluded.status}`);

  const exact = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0, 2), splitMethod: 'Exact', rules: { [riya.id]: 25.25, [aman.id]: 74.75 } });
  check('Exact split matching total', exact.status === 201 && exact.data.expense.splits[riya.id] === 25.25 && exact.data.expense.splits[aman.id] === 74.75, JSON.stringify(exact.data.expense?.splits));
  const exactOver = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0, 2), splitMethod: 'Exact', rules: { [riya.id]: 60, [aman.id]: 41 } });
  const exactUnder = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0, 2), splitMethod: 'Exact', rules: { [riya.id]: 40, [aman.id]: 59 } });
  check('Reject exact splits above and below expense', exactOver.status === 400 && exactUnder.status === 400, `over=${exactOver.status}; under=${exactUnder.status}`);
  const exactCent = await addExpense({ groupId: group.id, amount: 10, paidBy: riya.id, participants: [riya.id], splitMethod: 'Exact', rules: { [riya.id]: 10.01 } });
  check('Reject exact split off by one cent', exactCent.status === 400, `status=${exactCent.status}; stored=${exactCent.data.expense?.splits?.[riya.id]}`);

  const shares = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0,2), splitMethod: 'Shares', rules: { [riya.id]: 1, [aman.id]: 3 } });
  check('Unequal share weights produce correct amounts', shares.status === 201 && shares.data.expense.splits[riya.id] === 25 && shares.data.expense.splits[aman.id] === 75, JSON.stringify(shares.data.expense?.splits));
  const zeroShares = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0,2), splitMethod: 'Shares', rules: { [riya.id]: 0, [aman.id]: 0 } });
  check('Reject all-zero share weights', zeroShares.status === 400, `status=${zeroShares.status}; splits=${JSON.stringify(zeroShares.data.expense?.splits)}`);
  const negativeShares = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0,2), splitMethod: 'Shares', rules: { [riya.id]: -1, [aman.id]: 2 } });
  check('Reject negative share weight', negativeShares.status === 400, `status=${negativeShares.status}`);

  const percent = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0,2), splitMethod: 'Percent', rules: { [riya.id]: 33.3, [aman.id]: 66.7 } });
  check('Decimal percentages summing to 100', percent.status === 201 && Object.values(percent.data.expense.splits).reduce((a,b) => a+b,0) === 100, JSON.stringify(percent.data.expense?.splits));
  const percentOver = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0,2), splitMethod: 'Percent', rules: { [riya.id]: 60, [aman.id]: 41 } });
  const percentUnder = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0,2), splitMethod: 'Percent', rules: { [riya.id]: 40, [aman.id]: 59 } });
  check('Reject percentages above and below 100', percentOver.status === 400 && percentUnder.status === 400, `over=${percentOver.status}; under=${percentUnder.status}`);
  const unknownMethod = await addExpense({ groupId: group.id, amount: 100, paidBy: riya.id, participants: members.slice(0,2), splitMethod: 'invalid' });
  check('Reject unsupported split method', unknownMethod.status === 400, `status=${unknownMethod.status}; defaulted=${unknownMethod.data.expense?.splitMethod}`);

  const emptyParticipants = await addExpense({ groupId: group.id, amount: 10, paidBy: riya.id, participants: [] });
  const zero = await addExpense({ groupId: group.id, amount: 0, paidBy: riya.id, participants: [riya.id] });
  const negative = await addExpense({ groupId: group.id, amount: -1, paidBy: riya.id, participants: [riya.id] });
  const invalidNumber = await addExpense({ groupId: group.id, amount: 'abc', paidBy: riya.id, participants: [riya.id] });
  check('Reject missing participants, zero, negative, and nonnumeric amounts', emptyParticipants.status === 400 && zero.status === 400 && negative.status === 400 && invalidNumber.status === 400, `empty=${emptyParticipants.status}; zero=${zero.status}; negative=${negative.status}; text=${invalidNumber.status}`);
  const whitespaceTitle = await addExpense({ groupId: group.id, title: '   ', amount: 10, paidBy: riya.id, participants: [riya.id] });
  check('Reject whitespace-only expense title', whitespaceTitle.status === 400, `status=${whitespaceTitle.status}`);
  const huge = await addExpense({ groupId: group.id, amount: 1e100, paidBy: riya.id, participants: [riya.id] });
  check('Reject unbounded extreme expense amount', huge.status === 400, `status=${huge.status}; stored=${huge.data.expense?.amount}`);

  const finance = await createGroup('QA provided financial example', riya.id);
  for (const user of [aman, karan, neha]) await call(`/groups/${finance.id}/members`, 'POST', { name: user.name, email: user.email });
  const people = [riya, aman, karan, neha];
  for (const [payer, amount] of [[aman,7500],[riya,10000],[karan,3000],[neha,4000]]) {
    await addExpense({ groupId: finance.id, title: `Paid by ${payer.name}`, amount, paidBy: payer.id, participants: people.map(user => user.id), splitMethod: 'Exact', rules: Object.fromEntries(people.map(user => [user.id, amount / 4])) });
  }
  const financeState = (await call('/state')).data;
  const financeExpenses = financeState.expenses.filter(item => item.groupId === finance.id);
  const paid = Object.fromEntries(people.map(user => [user.id, financeExpenses.filter(item => item.paidBy === user.id).reduce((sum,item) => sum + item.amount,0)]));
  const allocated = Object.fromEntries(people.map(user => [user.id, financeExpenses.reduce((sum,item) => sum + Number(item.splits[user.id] || 0),0)]));
  const balances = Object.fromEntries(people.map(user => [user.id, paid[user.id] - allocated[user.id]]));
  const totalPaid = Object.values(paid).reduce((a,b) => a+b,0), totalAllocated = financeExpenses.reduce((a,item) => a + Object.values(item.splits).reduce((x,y)=>x+y,0),0);
  check('Financial sample payments total ₹24,500', totalPaid === 24500, JSON.stringify(paid));
  check('Financial sample shares total ₹24,500', totalAllocated === 24500, `shares=${totalAllocated}`);
  check('Financial sample balances match supplied values and sum to zero', balances[aman.id] === 1375 && balances[riya.id] === 3875 && balances[karan.id] === -3125 && balances[neha.id] === -2125 && Object.values(balances).reduce((a,b)=>a+b,0) === 0, JSON.stringify(balances));
  const transferResult = await call(`/groups/${finance.id}/transfers`);
  const expected = 'u-karan->u-aman:1375.00|u-karan->u-riya:1750.00|u-neha->u-riya:2125.00';
  check('Financial sample settlement suggestions match requested plan', idSet(transferResult.data.transfers) === expected, idSet(transferResult.data.transfers));
  check('Settlement plan total equals ₹5,250 and settles all balances', transferResult.data.transfers.reduce((sum,item)=>sum+item.amount,0) === 5250, JSON.stringify(transferResult.data.transfers));
  const transfer = transferResult.data.transfers[0];
  const tooMuch = await call(`/groups/${finance.id}/settlements`, 'POST', { from: transfer.from, to: transfer.to, amount: transfer.amount + 1 });
  const invalidSettlement = await call(`/groups/${finance.id}/settlements`, 'POST', { from: transfer.from, to: transfer.to, amount: -1 });
  const invalidTextSettlement = await call(`/groups/${finance.id}/settlements`, 'POST', { from: transfer.from, to: transfer.to, amount: 'abc' });
  check('Reject overpayment and invalid settlement values', tooMuch.status === 409 && invalidSettlement.status === 400 && invalidTextSettlement.status === 400, `over=${tooMuch.status}; invalid=${invalidSettlement.status}; text=${invalidTextSettlement.status}`);
  const partialAmount = transfer.amount / 2;
  const partial = await call(`/groups/${finance.id}/settlements`, 'POST', { from: transfer.from, to: transfer.to, amount: partialAmount });
  const partialState = await call(`/groups/${finance.id}/transfers`);
  const remaining = partialState.data.transfers.find(item => item.from === transfer.from && item.to === transfer.to)?.amount;
  check('Partial settlement reduces only the outstanding amount', partial.status === 201 && remaining === transfer.amount - partialAmount, `remaining=${remaining}; original=${transfer.amount}`);
  const complete = await call(`/groups/${finance.id}/settlements`, 'POST', { from: transfer.from, to: transfer.to, amount: remaining });
  const repeated = await call(`/groups/${finance.id}/settlements`, 'POST', { from: transfer.from, to: transfer.to, amount: remaining });
  check('Complete settlement clears transfer and repeated payment is rejected', complete.status === 201 && repeated.status === 409, `complete=${complete.status}; repeated=${repeated.status}`);
  const afterSettlement = await call(`/groups/${finance.id}/transfers`);
  check('Settlement history is returned by API', afterSettlement.data.settled.length === 2, `history=${afterSettlement.data.settled.length}`);

  // Group settlement: "Mark as Settled" records every remaining transfer, activity is logged.
  const activityBefore = (await call('/state')).data.activity.length;
  const settleAll = await call(`/groups/${finance.id}/settle-all`, 'POST', {});
  const afterAll = await call(`/groups/${finance.id}/transfers`);
  const stateAfterAll = (await call('/state')).data;
  check('Settle-all clears every transfer and records them in history', settleAll.status === 201 && afterAll.data.transfers.length === 0 && afterAll.data.settled.length === 2 + settleAll.data.settlements.length, `status=${settleAll.status}; left=${afterAll.data.transfers.length}`);
  check('Settle-all adds an activity entry at the top', stateAfterAll.activity.length === activityBefore + 1 && stateAfterAll.activity[0].groupId === finance.id, stateAfterAll.activity[0]?.text);
  const settleAllAgain = await call(`/groups/${finance.id}/settle-all`, 'POST', {});
  check('Settle-all with nothing left is rejected', settleAllAgain.status === 409, `status=${settleAllAgain.status}`);

  // Payment requests: pay part, pay the rest, settle outside, validation.
  const kunal = initial.users.find(user => user.email === 'kunal@example.com');
  const seedRequest = initial.paymentRequests.find(item => item.id === 'pr-cloth');
  check('Seed has Kunal and the Cloth payment request', Boolean(kunal) && seedRequest?.amount === 3000 && seedRequest.paidBy === kunal.id, JSON.stringify(seedRequest));
  const created = await call('/payment-requests', 'POST', { title: 'Audit cab', amount: 900, paidBy: kunal.id, participants: [riya.id, neha.id] });
  const requestId = created.data.request?.id;
  check('Create an even payment request including the payer', created.status === 201 && created.data.request.splits[riya.id] === 300 && created.data.request.splits[kunal.id] === 300, JSON.stringify(created.data.request?.splits));
  const badRequest = await call('/payment-requests', 'POST', { title: '', amount: -5, paidBy: kunal.id, participants: [riya.id] });
  check('Reject an invalid payment request', badRequest.status === 400, `status=${badRequest.status}`);
  const pay = amount => call(`/payment-requests/${requestId}/payments`, 'POST', { from: riya.id, amount });
  const partPay = await pay(100);
  check('Pay part of a request leaves the remainder due', partPay.status === 201 && partPay.data.remaining === 200, JSON.stringify(partPay.data));
  const tooMuchPay = await pay(250);
  const badPay = await pay('abc');
  const payerPays = await call(`/payment-requests/${requestId}/payments`, 'POST', { from: kunal.id, amount: 10 });
  check('Reject overpaying, bad amounts and the payer paying themselves', tooMuchPay.status === 409 && badPay.status === 400 && payerPays.status === 400, `over=${tooMuchPay.status}; bad=${badPay.status}; payer=${payerPays.status}`);
  const outside = await call(`/payment-requests/${requestId}/payments`, 'POST', { from: riya.id, method: 'outside' });
  check('Settle outside closes the whole remaining balance', outside.status === 201 && outside.data.payment.amount === 200 && outside.data.payment.method === 'outside' && outside.data.remaining === 0, JSON.stringify(outside.data));
  const afterClose = await pay(1);
  check('A closed share cannot be paid again', afterClose.status === 409, `status=${afterClose.status}`);
  const requestState = (await call('/state')).data;
  check('Request payments never change group balances', requestState.settlements.filter(item => item.requestId === requestId).every(item => item.groupId === null), 'groupId null');
  check('Request actions log newest-first activity for the people involved', requestState.activity[0].text.includes('settled outside') && requestState.activity[0].userIds.includes(riya.id) && requestState.activity.filter(item => item.requestId === requestId).length === 3, requestState.activity[0].text);

  // Per-expense payments: every group expense is a payment request for the members who owe the payer.
  const payGroup = await createGroup('QA per-expense payments', aman.id);
  for (const user of [riya, karan]) await call(`/groups/${payGroup.id}/members`, 'POST', { name: user.name, email: user.email });
  const cloth = (await addExpense({ groupId: payGroup.id, title: 'QA Cloth', amount: 3000, paidBy: aman.id, participants: [aman.id, riya.id, karan.id] })).data.expense;
  const payExpense = body => call(`/payment-requests/${cloth.id}/payments`, 'POST', body);
  const netOf = async userId => (await call(`/groups/${payGroup.id}/transfers`)).data.transfers.filter(item => item.from === userId).reduce((sum, item) => sum + item.amount, 0);
  check('Group expense shares are due to the payer before any payment', await netOf(riya.id) === 1000 && await netOf(karan.id) === 1000, `riya=${await netOf(riya.id)}`);
  const expensePart = await payExpense({ from: riya.id, amount: 400 });
  check('Pay part against a group expense', expensePart.status === 201 && expensePart.data.remaining === 600 && expensePart.data.payment.expenseId === cloth.id && expensePart.data.payment.groupId === payGroup.id && expensePart.data.payment.to === aman.id, JSON.stringify(expensePart.data));
  check('Group balance drops by the part payment', await netOf(riya.id) === 600 && await netOf(karan.id) === 1000, `riya=${await netOf(riya.id)}`);
  const expenseOver = await payExpense({ from: riya.id, amount: 600.01 });
  const expensePayer = await payExpense({ from: aman.id, amount: 5 });
  const expenseOutsider = await payExpense({ from: neha.id, amount: 5 });
  check('Reject overpaying an expense, the payer and non-participants', expenseOver.status === 409 && expensePayer.status === 400 && expenseOutsider.status === 400, `over=${expenseOver.status}; payer=${expensePayer.status}; outsider=${expenseOutsider.status}`);
  const expenseFull = await payExpense({ from: riya.id, amount: 600 });
  check('Pay the rest of an expense in full', expenseFull.status === 201 && expenseFull.data.remaining === 0 && await netOf(riya.id) === 0, JSON.stringify(expenseFull.data));
  const expenseAgain = await payExpense({ from: riya.id, amount: 1 });
  check('A paid-up expense share cannot be paid again', expenseAgain.status === 409, `status=${expenseAgain.status}`);
  const expenseOutside = await payExpense({ from: karan.id, method: 'outside' });
  check('Payer closes one member\'s expense share as settled outside', expenseOutside.status === 201 && expenseOutside.data.payment.method === 'outside' && expenseOutside.data.payment.amount === 1000 && await netOf(karan.id) === 0, JSON.stringify(expenseOutside.data));
  const expenseState = (await call('/state')).data;
  const expenseGroupTransfers = (await call(`/groups/${payGroup.id}/transfers`)).data;
  check('After all payments the group has nothing left to settle', expenseGroupTransfers.transfers.length === 0 && expenseGroupTransfers.settled.length === 3, JSON.stringify(expenseGroupTransfers.transfers));
  const paymentActivity = expenseState.activity.filter(item => item.expenseId === cloth.id);
  check('Expense payments log newest-first activity in the group', paymentActivity.length === 3 && expenseState.activity[0].text.includes('settled outside') && expenseState.activity[0].groupId === payGroup.id && paymentActivity[1].text.startsWith('Riya paid ₹600 to Aman for QA Cloth') && paymentActivity[2].text.startsWith('Riya paid ₹400 to Aman for QA Cloth'), expenseState.activity.slice(0, 3).map(item => item.text).join(' / '));
  check('Activity of an expense payment names both people', paymentActivity.every(item => item.userIds.includes(aman.id)) && paymentActivity.slice(1).every(item => item.userIds.includes(riya.id)), JSON.stringify(paymentActivity[1]?.userIds));
  // A group-level "Mark as Settled" covers open expense shares first-in-first-out (shared/payments.js).
  const cab = (await addExpense({ groupId: payGroup.id, title: 'QA Cab', amount: 300, paidBy: karan.id, participants: [aman.id, riya.id, karan.id] })).data.expense;
  const mineOnly = await call(`/groups/${payGroup.id}/settle-all`, 'POST', { memberId: riya.id });
  check('Mark as Settled can be limited to one member\'s transfers', mineOnly.status === 201 && mineOnly.data.settlements.length === 1 && mineOnly.data.settlements[0].from === riya.id && mineOnly.data.transfers.length === 1, JSON.stringify(mineOnly.data.settlements));
  const afterMarked = await payExpense({ from: riya.id, amount: 1 }); // sanity: cloth stays closed
  const cabPay = await call(`/payment-requests/${cab.id}/payments`, 'POST', { from: riya.id, amount: 1 });
  check('A group settlement already covers that member\'s expense share', afterMarked.status === 409 && cabPay.status === 409, `cloth=${afterMarked.status}; cab=${cabPay.status}`);

  const isolated = await createGroup('QA isolated group', neha.id);
  await addExpense({ groupId: isolated.id, amount: 99, paidBy: neha.id, participants: [neha.id] });
  const afterIsolation = (await call('/state')).data;
  check('Expense remains scoped to its group', afterIsolation.expenses.filter(item => item.groupId === isolated.id).length === 1 && afterIsolation.expenses.filter(item => item.groupId === finance.id).length === 4, `finance=${afterIsolation.expenses.filter(item=>item.groupId===finance.id).length}; isolated=${afterIsolation.expenses.filter(item=>item.groupId===isolated.id).length}`);
  const crud = await createGroup('QA CRUD group', neha.id);
  const removable = await call(`/groups/${crud.id}/members`, 'POST', { name: 'Temporary Member', email: 'temporary-crud@example.com' });
  const removeMember = await call(`/groups/${crud.id}/members/${removable.data.user.id}`, 'DELETE');
  check('Remove group member with no financial history', removeMember.status === 200 && !removeMember.data.group.members.includes(removable.data.user.id), `status=${removeMember.status}`);
  const activeMember = await call(`/groups/${crud.id}/members`, 'POST', { name: 'History Member', email: 'history-crud@example.com' });
  const crudExpense = await addExpense({ groupId: crud.id, amount: 100, paidBy: neha.id, participants: [neha.id, activeMember.data.user.id] });
  const protectedRemoval = await call(`/groups/${crud.id}/members/${activeMember.data.user.id}`, 'DELETE');
  check('Prevent removing member referenced by an expense', protectedRemoval.status === 409, `status=${protectedRemoval.status}`);
  const editedExpense = await call(`/expenses/${crudExpense.data.expense.id}`, 'PATCH', { title: 'Updated QA expense', amount: 120, paidBy: neha.id, participants: [neha.id, activeMember.data.user.id], splitMethod: 'Evenly', rules: {} });
  check('Edit expense without creating a duplicate', editedExpense.status === 200 && editedExpense.data.expense.amount === 120 && (await call('/state')).data.expenses.filter(item => item.id === crudExpense.data.expense.id).length === 1, `status=${editedExpense.status}`);
  const deletedExpense = await call(`/expenses/${crudExpense.data.expense.id}`, 'DELETE');
  check('Delete expense from records and calculations', deletedExpense.status === 200 && !(await call('/state')).data.expenses.some(item => item.id === crudExpense.data.expense.id), `status=${deletedExpense.status}`);
  const deletedGroup = await call(`/groups/${crud.id}`, 'DELETE');
  const afterGroupDelete = (await call('/state')).data;
  check('Delete group and cascade its expenses/settlements/activity', deletedGroup.status === 200 && !afterGroupDelete.groups.some(item => item.id === crud.id) && !afterGroupDelete.expenses.some(item => item.groupId === crud.id) && !afterGroupDelete.settlements.some(item => item.groupId === crud.id), `status=${deletedGroup.status}`);
  const updatedGroup = await call(`/groups/${group.id}`, 'PATCH', { name: 'Updated QA group', budget: 1234 });
  check('Group API updates details', updatedGroup.status === 200 && updatedGroup.data.group.name === 'Updated QA group' && updatedGroup.data.group.budget === 1234, JSON.stringify(updatedGroup.data.group));

  const copy = path.join(root, 'work', 'qa', 'server-copy');
  await copyServer(copy);
  await fs.writeFile(path.join(copy, 'data', 'mock-db.json'), '{ malformed', 'utf8');
  malformedProcess = spawn(process.execPath, ['index.js'], { cwd: copy, env: { ...process.env, PORT: '4019' }, stdio: 'ignore' });
  let recovered;
  for (let attempt = 0; attempt < 30; attempt++) {
    try { const response = await fetch('http://127.0.0.1:4019/api/state'); if (response.ok) { recovered = await response.json(); break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  const corruptBackup = (await fs.readdir(path.join(copy, 'data'))).some(name => name.startsWith('mock-db.json.corrupt-'));
  check('Malformed persisted JSON is backed up and service recovers from seed', Boolean(recovered?.users?.length) && corruptBackup, `recovered=${Boolean(recovered)}; backup=${corruptBackup}`);
  malformedProcess.kill('SIGTERM'); malformedProcess = undefined;
} catch (error) {
  results.push({ name: 'Audit runner did not complete', status: 'BLOCKED', details: error.stack || error.message });
} finally {
  serverProcess?.kill('SIGTERM');
  persistenceProcess?.kill('SIGTERM');
  malformedProcess?.kill('SIGTERM');
  await fs.rm(dbPath, { force: true });
  // Remove the temporary copies this audit made.
  for (const name of ['restart-copy', 'server-copy', 'shared']) {
    await fs.rm(path.join(qaDir, name), { recursive: true, force: true });
  }
}

console.log(JSON.stringify({ results, counts: Object.fromEntries(['PASS','FAIL','BLOCKED'].map(status => [status, results.filter(item => item.status === status).length])) }, null, 2));
