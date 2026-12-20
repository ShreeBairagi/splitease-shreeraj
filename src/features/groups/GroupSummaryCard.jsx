import Avatar from '../../components/Avatar.jsx';
import { formatDateRange, money } from '../../utils/format.js';
import BudgetAlert from './BudgetAlert.jsx';
import DetailsIcon from './DetailsIcon.jsx';

const MAX_AVATARS = 5;

// The blue "Your group" card: dates, member avatars and spending against the budget.
export default function GroupSummaryCard({ group, members, spent, percent }) {
  return (
    <section className="gd-summary">
      <img className="gd-summary__art" src="assets/goa-illustration.png" alt="" />
      <span className="gd-badge">
        <DetailsIcon name="plane" />
        YOUR GROUP
      </span>
      <div className="gd-summary__name">
        <h2>{group.name}</h2>
        <p>
          <DetailsIcon name="calendar" size={15} />
          {formatDateRange(group.startDate, group.endDate)}
        </p>
      </div>
      <div className="gd-summary__people">
        <div className="gd-avatars">
          {members.slice(0, MAX_AVATARS).map(user => (
            <Avatar key={user.id} user={user} size={35} className="gd-avatars__item" />
          ))}
        </div>
        <span>{members.length} members</span>
      </div>
      <div className="gd-budget">
        <div className="gd-budget__totals">
          <div>
            <span>Total spending</span>
            <strong>{money(spent)}</strong>
          </div>
          <div className="gd-budget__right">
            <span>Budget</span>
            <strong>{money(group.budget)}</strong>
          </div>
        </div>
        <div className="gd-budget__track" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin="0" aria-valuemax="100">
          <div className="gd-budget__fill" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <BudgetAlert group={group} spent={spent} />
    </section>
  );
}
