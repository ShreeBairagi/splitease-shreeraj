import { iconFor } from '../expenses/categories.js';
import { money } from '../../utils/format.js';

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const formatShort = value => (value ? shortDate.format(new Date(`${String(value).slice(0, 10)}T00:00:00Z`)) : '');

function SectionHead({ title, subtitle, action, onAction }) {
  return (
    <div className="overview-card__head">
      <div className="overview-card__heading">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <button className="overview-link overview-link--arrow" onClick={onAction}>
        {action}
        <img src="assets/arrow-right.svg" alt="" width="14" height="14" />
      </button>
    </div>
  );
}

// Latest expenses across the person's groups (phones show the first two, desktop all given).
export function RecentExpenses({ expenses, groupsById, onViewAll }) {
  return (
    <section className="overview-card">
      <SectionHead
        title="Recent Expenses"
        subtitle="The latest costs from your group"
        action="View all"
        onAction={onViewAll}
      />
      <div className="overview-list">
        {expenses.length === 0 && <p className="overview-empty">No expenses yet.</p>}
        {expenses.map((item, index) => (
          <div className={`overview-row ${index >= 2 ? 'overview-row--desktop-only' : ''}`} key={item.id}>
            <span className="overview-row__icon">
              <img src={`assets/${iconFor(item.category)}`} alt="" width="16" height="16" />
            </span>
            <span className="overview-row__text">
              <strong>{item.title}</strong>
              <small>
                {item.category} · {groupsById[item.groupId]?.name}
              </small>
            </span>
            <span className="overview-row__end">
              <strong>{money(item.amount)}</strong>
              <small>{formatShort(item.date)}</small>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

// Latest activity lines across the person's groups (newest first already).
export function RecentActivity({ activity, onViewAll }) {
  return (
    <section className="overview-card">
      <SectionHead title="Recent Activity" action="View all" onAction={onViewAll} />
      <div className="overview-list">
        {activity.length === 0 && <p className="overview-empty">Nothing has happened yet.</p>}
        {activity.map((item, index) => (
          <div
            className={`overview-row overview-row--activity ${index >= 2 ? 'overview-row--desktop-only' : ''}`}
            key={item.id}
          >
            <img src="assets/activity.svg" alt="" width="16" height="16" />
            <strong>{item.text}</strong>
            <small>{formatShort(item.date)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

// Who owes whom right now (the suggested transfers), worded as "You owe" / "owes you".
export function BalanceOverview({ transfers, me, usersById, onSettle }) {
  const lines = transfers.filter(item => item.from === me.id || item.to === me.id).slice(0, 3);
  return (
    <section className="overview-card">
      <SectionHead title="Balance Overview" subtitle="Who owes and who gets back" action="Settle up" onAction={onSettle} />
      {lines.length === 0 && <p className="overview-empty">All settled. Nobody owes anything right now.</p>}
      {lines.length > 0 && (
        <div className="overview-list">
          {lines.map(item => {
            const owing = item.from === me.id;
            const other = usersById[owing ? item.to : item.from];
            return (
              <div className="overview-row overview-row--activity" key={`${item.from}-${item.to}`}>
                <strong>{owing ? `You owe ${other?.name}` : `${other?.name} owes you`}</strong>
                <small className={owing ? '' : 'overview-green'}>{money(item.amount)}</small>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
