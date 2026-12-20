import { money } from '../../utils/format.js';
import { toPaise, fromPaise } from '../../../shared/splits.js';
import { formatShortDate } from './expenseDates.js';
import { iconFor } from './categories.js';

// The card with the count, the total and one row per expense. Tapping a row opens it for editing.
export default function ExpenseResults({ rows }) {
  const totalPaise = rows.reduce((sum, { expense }) => sum + toPaise(expense.amount), 0);

  return (
    <section className="expenses-results" aria-label="Expenses">
      <div className="expenses-results__head">
        <h2>{rows.length === 1 ? '1 expense' : `${rows.length} expenses`}</h2>
        <span>{money(fromPaise(totalPaise))} total</span>
      </div>
      {rows.length ? (
        <ul className="expenses-results__list">
          {rows.map(({ expense, group, sortDate }) => (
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
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="expenses-results__empty">No expenses match. Try another search or category.</p>
      )}
    </section>
  );
}
