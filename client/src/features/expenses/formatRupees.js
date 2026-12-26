const withPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// 600 -> "₹600.00". The Add Expense screen always shows paise (utils/format.js `money` hides ".00").
export const rupees = value => withPaise.format(Number(value) || 0);
