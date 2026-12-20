import { money } from '../../utils/format.js';
import { iconFor } from '../expenses/categories.js';

// Tappable expense rows (open the expense to edit it). `detail(expense)` is the grey line
// under the title: Desktop/Expenses tab show the group name, the Activity tab "Expense added".
export default function GroupExpenseRows({ expenses, detail, onOpen, tone = '' }) {
  return (
    <div className="gd-expenses">
      {expenses.map(item => (
        <button className={`gd-expense ${tone}`} key={item.id} onClick={() => onOpen(item)}>
          <span className="gd-expense__icon">
            <img src={`assets/${iconFor(item.category)}`} alt="" width="16" height="16" />
          </span>
          <span className="gd-expense__text">
            <strong>{item.title}</strong>
            <small>{detail(item)}</small>
          </span>
          <span className="gd-expense__amount">
            <strong>{money(item.amount)}</strong>
            <small>{item.date}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
