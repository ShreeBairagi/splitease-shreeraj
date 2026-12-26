import DetailsIcon from './DetailsIcon.jsx';
import GroupExpenseRows from './GroupExpenseRows.jsx';

const RECENT_COUNT = 5;

// "Recent expenses" card: the latest expenses of this group, each opening the expense editor.
export default function GroupRecentExpenses({ group, expenses, onOpenExpense, onViewAll }) {
  return (
    <section className="gd-card gd-recent">
      <div className="gd-card__head">
        <h2>Recent expenses</h2>
        <button className="gd-link" onClick={onViewAll}>
          View all expenses
          <DetailsIcon name="arrow-right" size={14} />
        </button>
      </div>
      {expenses.length ? (
        <GroupExpenseRows
          expenses={expenses.slice(0, RECENT_COUNT)}
          detail={item => `${item.category} · ${group.name}`}
          onOpen={onOpenExpense}
        />
      ) : (
        <p className="gd-empty">No expenses yet. Use Add Expense to create the first split.</p>
      )}
    </section>
  );
}
