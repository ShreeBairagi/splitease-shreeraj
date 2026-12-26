// Numbers shown on Group Details, worked out from the group's expenses.
// Everything is computed from expense data so totals can never drift from the list.
import { CATEGORIES } from '../expenses/categories.js';

const sum = values => values.reduce((total, value) => total + Number(value || 0), 0);

// Expenses of one group, newest first (the server adds new expenses to the top).
export const expensesOfGroup = (group, expenses) => expenses.filter(item => item.groupId === group.id);

// Total spending and how much of the budget it uses (0-100).
export function budgetProgress(group, groupExpenses) {
  const spent = sum(groupExpenses.map(item => item.amount));
  const percent = group.budget > 0 ? Math.min(100, (spent / group.budget) * 100) : 0;
  return { spent, percent };
}

// One row per member. Only the signed-in user's row carries money figures (paid, share and
// what they owe or are owed); other members get `private: true` so their numbers never reach the page.
// `netBalances` comes from useApp().groupBalances(group) and already includes settlements.
export function memberStats(members, groupExpenses, netBalances, meId) {
  return members.map(user => {
    if (user.id !== meId) return { user, private: true };
    return {
      user,
      private: false,
      paid: sum(groupExpenses.filter(item => item.paidBy === user.id).map(item => item.amount)),
      share: sum(groupExpenses.map(item => item.splits?.[user.id])),
      balance: netBalances[user.id] || 0,
    };
  });
}

// Spending per category in the Figma order, with each category's share of the total in percent.
export function categoryTotals(groupExpenses) {
  const total = sum(groupExpenses.map(item => item.amount));
  return CATEGORIES.map(category => {
    const amount = sum(groupExpenses.filter(item => item.category === category).map(item => item.amount));
    return { category, amount, percent: total > 0 ? (amount / total) * 100 : 0 };
  }).filter(item => item.amount > 0);
}
