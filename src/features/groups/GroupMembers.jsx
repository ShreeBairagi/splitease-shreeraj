import Avatar from '../../components/Avatar.jsx';
import { money } from '../../utils/format.js';

// Sign-free wording for what the signed-in user owes or is owed.
function balanceText(balance) {
  if (balance > 0) return `You are owed ${money(balance)}`;
  if (balance < 0) return `You owe ${money(-balance)}`;
  return 'Settled';
}

// Members table. Only the signed-in user's own row shows paid, share and balance. A table on desktop, cards on mobile
// (the same markup; CSS rearranges the cells).
export default function GroupMembers({ stats, meId }) {
  return (
    <section className="gd-card gd-members">
      <div className="gd-card__head">
        <h2>Members</h2>
        <span className="gd-count">{stats.length} members</span>
      </div>
      <div className="gd-members__heading" aria-hidden="true">
        <span>Member</span>
        <span>Amount paid</span>
        <span>Individual share</span>
        <span>Current balance</span>
      </div>
      <div className="gd-members__list">
        {stats.map(row => (
          <div className="gd-member" key={row.user.id}>
            <div className="gd-member__who">
              <Avatar user={row.user} size={31} className="gd-member__avatar" />
              <strong>{row.user.id === meId ? `${row.user.name} (you)` : row.user.name}</strong>
            </div>
            {row.private ? (
              <span className="gd-member__private">Visible to them only</span>
            ) : (
              <>
                <Stat label="Paid" value={money(row.paid)} />
                <Stat label="Share" value={money(row.share)} />
                <Stat label="Balance" value={balanceText(row.balance)} positive={row.balance > 0} />
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Stat({ label, value, positive }) {
  return (
    <div className={`gd-member__stat ${positive ? 'is-positive' : ''}`}>
      <small>{label}</small>
      <span>{value}</span>
    </div>
  );
}
