import Avatar from '../../components/Avatar.jsx';
import { money } from '../../utils/format.js';
import DetailsIcon from './DetailsIcon.jsx';
import GroupExpenseRows from './GroupExpenseRows.jsx';

const LATEST_COUNT = 3;

// "Karan and Neha owe Riya." for the pending payments (grouped by who is owed).
function owesSentence(transfers, usersById) {
  const names = ids => {
    const list = ids.map(id => usersById[id]?.name || 'Someone');
    return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
  };
  const creditors = [...new Set(transfers.map(item => item.to))];
  return creditors
    .map(creditor => {
      const debtors = [...new Set(transfers.filter(item => item.to === creditor).map(item => item.from))];
      return `${names(debtors)} ${debtors.length > 1 ? 'owe' : 'owes'} ${names([creditor])}.`;
    })
    .join(' ');
}

// Mobile "Activity" tab: pending settlements for the group and its latest split expenses.
export default function GroupActivityTab({ group, expenses, transfers, settledCount, usersById, onOpenExpense, onSettle }) {
  const total = transfers.reduce((sum, item) => sum + item.amount, 0);
  const people = [...new Set(transfers.flatMap(item => [item.from, item.to]))];
  const allCount = settledCount + transfers.length;
  const settledPercent = allCount ? (settledCount / allCount) * 100 : 100;

  return (
    <div className="gd-activity">
      <div className="gd-card__titles">
        <h2 className="gd-activity__title">Group activity</h2>
        <p className="gd-card__sub">Splits and settlement updates for {group.name}.</p>
      </div>

      <section className="gd-request">
        <div className="gd-request__head">
          <h3>Settlement request</h3>
          <span className="gd-request__badge">
            <DetailsIcon name="clock" size={12} />
            {transfers.length ? 'Pending' : 'Settled'}
          </span>
        </div>
        <strong className="gd-request__amount">{money(total)}</strong>
        {people.length > 0 && (
          <div className="gd-request__people">
            {people.map(id => (
              <Avatar key={id} user={usersById[id]} size={28} className="gd-request__avatar" />
            ))}
          </div>
        )}
        <div className="gd-request__progress">
          <div className="gd-request__track">
            <div style={{ width: `${settledPercent}%` }} />
          </div>
          <span>
            {settledCount} of {allCount} settled
          </span>
        </div>
        <p className="gd-request__note">
          {transfers.length ? owesSentence(transfers, usersById) : 'Everyone is settled up.'}
        </p>
        <button className="gd-request__button" onClick={onSettle}>
          View settlements
        </button>
      </section>

      <section className="gd-activity__recent">
        <h2 className="gd-activity__title">Recent split expenses</h2>
        {expenses.length ? (
          <GroupExpenseRows
            expenses={expenses.slice(0, LATEST_COUNT)}
            detail={item => `${item.category} · Expense added`}
            onOpen={onOpenExpense}
            tone="gd-expense--flat"
          />
        ) : (
          <p className="gd-empty">No expenses yet.</p>
        )}
      </section>
    </div>
  );
}
