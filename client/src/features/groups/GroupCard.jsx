import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import { formatDateRange, money } from '../../utils/format.js';
import { getGroupSpending } from './groupTotals.js';
import './groups.css';

const MAX_AVATARS = 4;

// A group card as drawn in Figma (Goa Trip 2026): details, member avatars and spending against
// the budget. Tapping the card opens the group. When `onAddMembers` is given, a compact
// "Add members" button is shown next to the member count (Figma has no such button).
export default function GroupCard({ group, onAddMembers }) {
  const { data, usersById, navigate } = useApp();
  const members = group.members.map(id => usersById[id]).filter(Boolean);
  const { count, spent, percent } = getGroupSpending(group, data.expenses);

  const open = () => navigate(`/groups/${group.id}`);

  return (
    <article
      className="groups-card"
      tabIndex="0"
      role="link"
      aria-label={`${group.name}, open group`}
      onClick={open}
      onKeyDown={event => {
        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          open();
        }
      }}
    >
      <img className="groups-card__art" src="assets/goa-illustration.png" alt="" width="149" height="92" />
      <div className="groups-card__details">
        <span className="groups-card__badge">
          <img src="assets/plane.svg" alt="" width="13" height="13" />
          YOUR GROUP
        </span>
        <h3 className="groups-card__name">{group.name}</h3>
        <p className="groups-card__dates">
          <img src="assets/calendar.svg" alt="" width="14" height="14" />
          {formatDateRange(group.startDate, group.endDate)}
        </p>
      </div>

      <div className="groups-card__members">
        <div className="groups-card__members-link">
          <span className="groups-card__avatars">
            {members.slice(0, MAX_AVATARS).map(member => (
              <Avatar key={member.id} user={member} size={30} className="groups-card__avatar" />
            ))}
          </span>
          <span className="groups-card__count">
            {group.members.length} {group.members.length === 1 ? 'member' : 'members'}
          </span>
          <img src="assets/arrow-right.svg" alt="" width="14" height="14" />
        </div>
        {onAddMembers && (
          <button
            type="button"
            className="groups-card__add"
            aria-label={`Add members to ${group.name}`}
            onClick={event => {
              event.stopPropagation();
              onAddMembers();
            }}
          >
            <span className="groups-card__add-pill">
              <img src="assets/plus.svg" alt="" width="13" height="13" />
              Add members
            </span>
          </button>
        )}
      </div>

      <div className="groups-card__spending">
        <div className="groups-card__spending-row">
          <span>
            <strong>Trip spending</strong> · {count} {count === 1 ? 'expense' : 'expenses'}
          </span>
          <span>
            <strong>{money(spent)}</strong> / {money(group.budget)}
          </span>
        </div>
        <div className="groups-card__track">
          <span className="groups-card__fill" style={{ width: `${percent}%` }} />
        </div>
        {group.budget > 0 && spent > group.budget && (
          <p className="budget-alert budget-alert--tag">Over budget by {money(spent - group.budget)}</p>
        )}
      </div>
    </article>
  );
}
