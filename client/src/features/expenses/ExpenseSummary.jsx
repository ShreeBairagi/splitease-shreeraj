import { rupees as money } from './formatRupees.js';
import { fromPaise } from '../../../../shared/splits.js';

// The blue "Expense summary" card; it follows the form while the person types.
export default function ExpenseSummary({ totalPaise, people }) {
  const perPerson = people ? Math.round(totalPaise / people) : 0;
  return (
    <section className="expense-form__summary">
      <h2>Expense summary</h2>
      <div className="expense-form__summary-row">
        <span>Total expense</span>
        <strong>{money(fromPaise(totalPaise))}</strong>
      </div>
      <div className="expense-form__summary-row">
        <span>Participants</span>
        <strong>{people}</strong>
      </div>
      <div className="expense-form__per-person">
        <span>Amount per person</span>
        <strong>{money(fromPaise(perPerson))}</strong>
      </div>
    </section>
  );
}
