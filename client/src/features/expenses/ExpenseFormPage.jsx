import { useApp } from '../../app/AppContext.jsx';
import Screen from '../../shell/Screen.jsx';
import ExpenseForm from './ExpenseForm.jsx';

// Route wrapper for #/expenses/new?group=<id> and #/expenses/:id/edit: finds what the form needs.
export default function ExpenseFormPage() {
  const { data, groups, route } = useApp();
  const expense = route.name === 'expense-edit' ? data.expenses.find(item => item.id === route.params.id) : undefined;

  if (route.name === 'expense-edit' && !expense) {
    return (
      <Screen back>
        <p className="expense-form__missing">This expense no longer exists.</p>
      </Screen>
    );
  }
  if (!groups.length) {
    return (
      <Screen back>
        <p className="expense-form__missing">Create a group first, then you can add expenses to it.</p>
      </Screen>
    );
  }

  // Key: opening another expense (or group) starts a fresh form instead of reusing old state.
  const startGroupId = expense?.groupId || route.query.group;
  return <ExpenseForm key={`${expense?.id || 'new'}-${startGroupId || ''}`} expense={expense} startGroupId={startGroupId} />;
}
