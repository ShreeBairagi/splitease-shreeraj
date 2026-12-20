import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import { money } from '../../utils/format.js';
import { describeBalance } from './balanceText.js';

const STATE_ICONS = { positive: 'settle-up', negative: 'settle-owe', neutral: 'settle-check-done' };

// "Your balance": what the signed-in person paid, their fair share and what they owe or are owed
// in the selected group. Other members' figures are deliberately not shown.
export default function MyBalance({ summary }) {
  const { me } = useApp();
  const mine = summary.members.find(member => member.id === me.id);
  if (!mine) return null;
  const balance = describeBalance(mine.net);

  return (
    <section className="settle-card settle-members-card" aria-labelledby="settle-members-title">
      <div className="settle-card__head">
        <h2 className="settle-card__title" id="settle-members-title">
          Your balance
        </h2>
      </div>
      <div className="settle-members">
        <article className="settle-member">
          <div className="settle-member__top">
            <Avatar user={me} size={28} />
            <div className="settle-member__who">
              <p className="settle-member__name">{me.name} (you)</p>
              <p className={`settle-member__state is-${balance.tone}`}>
                <img src={`assets/${STATE_ICONS[balance.tone]}.svg`} alt="" />
                {balance.label}
              </p>
            </div>
            <p className={`settle-member__amount is-${balance.tone}`}>{balance.text}</p>
          </div>
          <p className="settle-member__stats">
            <span>
              <span>You paid</span>
              {money(mine.paid)}
            </span>
            <span>
              <span>Your fair share</span>
              {money(mine.share)}
            </span>
          </p>
        </article>
      </div>
    </section>
  );
}
