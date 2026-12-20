// Budget rules, shared by the screens and the server.
//
// A group may have a `budget`. Spending is always worked out from the group's expenses, never stored.
//   budgetCheck(group, expenses)                       where the group stands now
//   budgetCheck(group, expenses, { amount, excludeId }) where it WOULD stand after saving an expense
//     amount     the expense being added or edited
//     excludeId  id of the expense being edited, so its old amount is not counted twice
//
// Returns { budget, spent, over, overBy }. `over` is true only when spending is above the budget
// (spending exactly equal to the budget is fine). `overBy` is 0 when not over.

const toPaise = amount => Math.round(Number(amount || 0) * 100);

export function budgetCheck(group, expenses, { amount = 0, excludeId = '' } = {}) {
  const budget = Number(group?.budget) || 0;
  const spentPaise =
    expenses
      .filter(item => item.groupId === group?.id && item.id !== excludeId)
      .reduce((sum, item) => sum + toPaise(item.amount), 0) + toPaise(amount);
  const budgetPaise = toPaise(budget);
  const over = budgetPaise > 0 && spentPaise > budgetPaise;
  return {
    budget,
    spent: spentPaise / 100,
    over,
    overBy: over ? (spentPaise - budgetPaise) / 100 : 0,
  };
}
