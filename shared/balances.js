// Rules for working out who owes whom.
//
// These are plain functions with no React or Express code in them. The server uses them
// to validate settlements and the React app uses them to show balances, so the two can
// never disagree. They keep working unchanged when MongoDB replaces the JSON file.
//
// Money is added up in whole paise (1/100 of a rupee) to avoid floating point drift.

const toPaise = amount => Math.round(Number(amount) * 100);

// Net balance per member, in rupees.
//   positive = other members owe this person
//   negative = this person owes other members
//   zero     = all settled
export function calculateNetBalances({ memberIds, expenses, settlements }) {
  const netPaise = Object.fromEntries(memberIds.map(id => [id, 0]));

  for (const expense of expenses) {
    // The payer is owed the full amount; each participant owes their own share.
    if (Object.hasOwn(netPaise, expense.paidBy)) {
      netPaise[expense.paidBy] += toPaise(expense.amount);
    }
    for (const [memberId, share] of Object.entries(expense.splits || {})) {
      if (Object.hasOwn(netPaise, memberId)) netPaise[memberId] -= toPaise(share);
    }
  }

  // A recorded settlement moves money from the payer back to the person they owed.
  // Payments linked to one expense (settlement.expenseId, see shared/payments.js) count like any
  // other settlement, unless that expense was deleted: then the payment is ignored.
  const expenseIds = new Set(expenses.map(expense => expense.id));
  for (const settlement of settlements) {
    if (settlement.expenseId && !expenseIds.has(settlement.expenseId)) continue;
    if (Object.hasOwn(netPaise, settlement.from)) netPaise[settlement.from] += toPaise(settlement.amount);
    if (Object.hasOwn(netPaise, settlement.to)) netPaise[settlement.to] -= toPaise(settlement.amount);
  }

  return Object.fromEntries(Object.entries(netPaise).map(([id, paise]) => [id, paise / 100]));
}

// Turns net balances into a short list of payments: [{ from, to, amount }].
// Each person who owes money pays the people they owe, one after another.
export function suggestTransfers(netBalances) {
  const entries = Object.entries(netBalances).map(([id, amount]) => [id, toPaise(amount)]);
  const debtors = entries
    .filter(([, paise]) => paise < 0)
    .map(([id, paise]) => ({ id, paise: -paise }));
  // Sorted so the server and the browser always produce the same list.
  const creditors = entries
    .filter(([, paise]) => paise > 0)
    .map(([id, paise]) => ({ id, paise }))
    .sort((a, b) => a.paise - b.paise || a.id.localeCompare(b.id));

  const transfers = [];
  while (debtors.length && creditors.length) {
    const debtor = debtors[0];
    const creditor = creditors[0];
    const paise = Math.min(debtor.paise, creditor.paise);
    transfers.push({ from: debtor.id, to: creditor.id, amount: paise / 100 });
    debtor.paise -= paise;
    creditor.paise -= paise;
    if (debtor.paise === 0) debtors.shift();
    if (creditor.paise === 0) creditors.shift();
  }
  return transfers;
}

// Convenience wrapper: everything for one group. The lists may contain other groups' data.
export function getGroupBalances({ group, expenses, settlements }) {
  const inGroup = item => item.groupId === group.id;
  const netBalances = calculateNetBalances({
    memberIds: group.members,
    expenses: expenses.filter(inGroup),
    settlements: settlements.filter(inGroup),
  });
  return { netBalances, transfers: suggestTransfers(netBalances) };
}

// What each member paid and what their fair share of the group's spending is, in rupees:
// { userId: { paid, share } }.
export function calculateMemberTotals({ memberIds, expenses }) {
  const totals = Object.fromEntries(memberIds.map(id => [id, { paid: 0, share: 0 }]));
  for (const expense of expenses) {
    if (totals[expense.paidBy]) totals[expense.paidBy].paid += toPaise(expense.amount);
    for (const [memberId, share] of Object.entries(expense.splits || {})) {
      if (totals[memberId]) totals[memberId].share += toPaise(share);
    }
  }
  return Object.fromEntries(
    Object.entries(totals).map(([id, { paid, share }]) => [id, { paid: paid / 100, share: share / 100 }]),
  );
}

// Everything the Settle Up screen shows for one group. Nothing is stored; it is all worked out
// from expenses and settlements, so it can never get out of date.
//   totalSpent / expenseCount / equalShare   the summary tiles (equalShare = per member)
//   members       [{ id, paid, share, net }]  net: positive = others owe them, negative = they owe
//   transfers     payments still needed to settle everyone: [{ from, to, amount }]
//   pendingTotal  sum of the transfers
//   completed     settlements already recorded for this group, oldest first
//   settledTotal  sum of the completed settlements
export function summarizeGroup({ group, expenses, settlements }) {
  const inGroup = item => item.groupId === group.id;
  const groupExpenses = expenses.filter(inGroup);
  const completed = settlements.filter(inGroup);
  const { netBalances, transfers } = getGroupBalances({ group, expenses, settlements });
  const totals = calculateMemberTotals({ memberIds: group.members, expenses: groupExpenses });
  const sumPaise = list => list.reduce((sum, item) => sum + toPaise(item.amount), 0);
  const totalPaise = sumPaise(groupExpenses);

  return {
    totalSpent: totalPaise / 100,
    expenseCount: groupExpenses.length,
    equalShare: group.members.length ? Math.round(totalPaise / group.members.length) / 100 : 0,
    members: group.members.map(id => ({ id, ...totals[id], net: netBalances[id] })),
    transfers,
    pendingTotal: sumPaise(transfers) / 100,
    completed,
    settledTotal: sumPaise(completed) / 100,
  };
}
