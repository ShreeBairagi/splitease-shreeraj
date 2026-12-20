import Avatar from '../../components/Avatar.jsx';
import { money } from '../../utils/format.js';

// "+₹1,375" / "−₹3,125" like Figma. Zero shows as plain ₹0.
function signedMoney(value) {
  if (value > 0) return `+${money(value)}`;
  if (value < 0) return `−${money(-value)}`;
  return money(0);
}

// Members with what each paid, their share and balance. A table on desktop, cards on mobile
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
        {stats.map(({ user, paid, share, balance }) => (
          <div className="gd-member" key={user.id}>
            <div className="gd-member__who">
              <Avatar user={user} size={31} className="gd-member__avatar" />
              <strong>{user.id === meId ? `${user.name} (you)` : user.name}</strong>
            </div>
            <Stat label="Paid" value={money(paid)} />
            <Stat label="Share" value={money(share)} />
            <Stat label="Balance" value={signedMoney(balance)} positive={balance > 0} />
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
