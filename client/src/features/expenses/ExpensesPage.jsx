import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import Screen from '../../shell/Screen.jsx';
import ExpenseFilters from './ExpenseFilters.jsx';
import ExpenseResults from './ExpenseResults.jsx';
import { toIsoDate } from './expenseDates.js';
import './expenses.css';

// All Expenses: every expense from every group the signed-in person belongs to, newest first.
export default function ExpensesPage() {
  const { data, groups, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const rows = useMemo(() => {
    const groupsById = Object.fromEntries(groups.map(group => [group.id, group]));
    const term = search.trim().toLowerCase();
    return data.expenses
      .filter(expense => groupsById[expense.groupId])
      .filter(expense => !category || expense.category === category)
      .map(expense => {
        const group = groupsById[expense.groupId];
        // Older expenses only have day and month, so borrow the year of the group's trip.
        const sortDate = toIsoDate(expense.date, Number(group.startDate?.slice(0, 4)) || undefined);
        return { expense, group, sortDate };
      })
      .filter(({ expense, group }) => !term || `${expense.title} ${expense.category} ${group.name}`.toLowerCase().includes(term))
      .sort((a, b) => b.sortDate.localeCompare(a.sortDate)); // stable: same-day expenses keep their saved order
  }, [data.expenses, groups, search, category]);

  return (
    <Screen>
      <div className="expenses-page">
        <div className="expenses-page__heading">
          <h1 className="expenses-page__title">All Expenses</h1>
          <button className="expenses-page__add" onClick={() => navigate('/expenses/new')}>
            <span className="icon expenses-page__add-icon" />
            Add Expense
          </button>
          <p className="expenses-page__subtitle">Complete transaction log across all your groups.</p>
        </div>
        <ExpenseFilters search={search} onSearch={setSearch} category={category} onCategory={setCategory} />
        <ExpenseResults rows={rows} />
      </div>
    </Screen>
  );
}
