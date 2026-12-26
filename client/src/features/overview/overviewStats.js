import { CATEGORIES } from '../expenses/categories.js';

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
