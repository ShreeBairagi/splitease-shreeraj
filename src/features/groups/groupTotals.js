// How much a group has spent so far, worked out from its expenses.
export function getGroupSpending(group, expenses) {
  const groupExpenses = expenses.filter(item => item.groupId === group.id);
  const spent = groupExpenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const percent = group.budget > 0 ? Math.min(100, (spent / group.budget) * 100) : 0;
  return { count: groupExpenses.length, spent, percent };
}

// "ongoing", "upcoming" or "completed", from the group's dates and today's date ("YYYY-MM-DD").
export function getGroupStatus(group, today = new Date().toISOString().slice(0, 10)) {
  if (group.endDate && group.endDate < today) return 'completed';
  if (group.startDate && group.startDate > today) return 'upcoming';
  return 'ongoing';
}
