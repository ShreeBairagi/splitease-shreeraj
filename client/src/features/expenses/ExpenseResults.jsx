import { useApp } from '../../app/AppContext.jsx';
import { dueFor, summarizeRequest } from '../../../../shared/payments.js';
import { money } from '../../utils/format.js';
import { toPaise, fromPaise } from '../../../../shared/splits.js';
import { formatShortDate } from './expenseDates.js';
import { iconFor } from './categories.js';

// What this expense means for the signed-in person only (never other members' numbers):
//   they paid it   "You are owed ₹3,000" or "All settled"
//   they share it  "You owe ₹1,000" or "You paid your share"
//   otherwise      nothing
function myPart(expense, data, meId) {
  if (expense.paidBy === meId) {
    const summary = summarizeRequest(expense, data);
    if (!summary.rows.length) return null;
    return summary.outstanding > 0
      ? { text: `You are owed ${money(summary.outstanding)}`, tone: 'owed' }
      : { text: 'All settled', tone: 'done' };
  }
  if (expense.splits?.[meId] === undefined) return null;
  const due = dueFor(expense, meId, data);
  return due > 0 ? { text: `You owe ${money(due)}`, tone: 'owe' } : { text: 'You paid your share', tone: 'done' };
}

// The card with the count, the total and one row per expense. Tapping a row opens it for editing.
export default function ExpenseResults({ rows }) {
  const { data, me } = useApp();
  const totalPaise = rows.reduce((sum, { expense }) => sum + toPaise(expense.amount), 0);

  return (
    <section className="expenses-results" aria-label="Expenses">
      <div className="expenses-results__head">
        <h2>{rows.length === 1 ? '1 expense' : `${rows.length} expenses`}</h2>
        <span>{money(fromPaise(totalPaise))} total</span>
      </div>
      {rows.length ? (
        <ul className="expenses-results__list">
          {rows.map(({ expense, group, sortDate }) => {
            const mine = myPart(expense, data, me.id);
            return (
            <li key={expense.id}>
              <a className="expenses-row" href={`#/expenses/${expense.id}/edit`}>
                <span className="expenses-row__icon">
                  <img src={`assets/${iconFor(expense.category)}`} alt="" width="16" height="16" />
                </span>
                <span className="expenses-row__text">
                  <strong>{expense.title}</strong>
                  <span>
                    {expense.category} · {group.name}
                  </span>
                </span>
                <span className="expenses-row__amount">
                  <strong>{money(expense.amount)}</strong>
                  <span>{formatShortDate(sortDate)}</span>
                  {mine && <span className={`expenses-row__mine is-${mine.tone}`}>{mine.text}</span>}
                </span>
              </a>
            </li>
            );
          })}
        </ul>
      ) : (
        <p className="expenses-results__empty">No expenses match. Try another search or category.</p>
      )}
    </section>
  );
}
