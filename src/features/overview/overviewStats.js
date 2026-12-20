import { CATEGORIES } from '../expenses/categories.js';

// The account-wide numbers on Overview, for one person across all of their groups.
//   owed  what other people still owe them (sum of their positive group balances)
//   owe   what they still owe others (sum of their negative group balances, shown as a positive number)
//   net   owed - owe
export function getAccountBalances(groups, userId, groupBalances) {
  let owed = 0;
  let owe = 0;
  for (const group of groups) {
    const balance = groupBalances(group).netBalances[userId] || 0;
    if (balance > 0) owed += balance;
    else owe += -balance;
  }
  // round to paise so float noise never turns "All settled" into a tiny balance
  return { owed, owe, net: Math.round((owed - owe) * 100) / 100 };
}

// Total spent per category, in the fixed category order, with each share of the grand total.
export function getCategoryTotals(expenses) {
  const grandTotal = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const rows = CATEGORIES.map(category => {
    const total = expenses
      .filter(item => item.category === category)
      .reduce((sum, item) => sum + Number(item.amount), 0);
    return { category, total, share: grandTotal ? total / grandTotal : 0 };
  });
  return { rows, grandTotal };
}
