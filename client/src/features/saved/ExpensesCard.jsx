import { useState } from 'react';
import { savedDataApi } from '../../services/savedData.js';
import { money } from '../../utils/format.js';
import ExpenseFields from './ExpenseFields.jsx';

const showDate = date =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Add an expense, and the list of saved expenses (the server sends them newest first).
export default function ExpensesCard({ people, expenses, busy, run }) {
  const [editingId, setEditingId] = useState('');

  const handleUpdate = async (expense, fields) => {
    const saved = await run(() => savedDataApi.updateExpense(expense._id, fields));
    if (saved) setEditingId('');
    return saved;
  };

  const handleRemove = expense => {
    if (window.confirm(`Delete “${expense.description}”?`)) run(() => savedDataApi.removeExpense(expense._id));
  };

  return (
    <section className="saved-card">
      <h2>Expenses</h2>
      {people.length === 0 ? (
        <p className="saved-empty">Add a person first, so you can say who paid.</p>
      ) : (
        <ExpenseFields
          people={people}
          busy={busy}
          submitLabel="Add expense"
          onSave={fields => run(() => savedDataApi.addExpense(fields))}
        />
      )}
      {people.length > 0 && expenses.length === 0 && <p className="saved-empty">No expenses yet.</p>}
      <ul className="saved-list">
        {expenses.map(expense =>
          editingId === expense._id ? (
            <li key={expense._id}>
              <ExpenseFields
                people={people}
                initial={expense}
                busy={busy}
                submitLabel="Save changes"
                onSave={fields => handleUpdate(expense, fields)}
                onCancel={() => setEditingId('')}
              />
            </li>
          ) : (
            <li key={expense._id}>
              <span className="saved-list__text">
                <strong>{expense.description}</strong>
                <small>
                  Paid by {expense.paidBy} on {showDate(expense.date)}
                </small>
              </span>
              <strong>{money(expense.amount)}</strong>
              <span className="saved-list__actions">
                <button className="btn" disabled={busy} aria-label={`Edit ${expense.description}`} onClick={() => setEditingId(expense._id)}>
                  Edit
                </button>
                <button className="btn" disabled={busy} aria-label={`Delete ${expense.description}`} onClick={() => handleRemove(expense)}>
                  Delete
                </button>
              </span>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
