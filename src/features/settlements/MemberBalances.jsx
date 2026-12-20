import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import { money } from '../../utils/format.js';
import { describeBalance } from './balanceText.js';

const STATE_ICONS = { positive: 'settle-up', negative: 'settle-owe', neutral: 'settle-check-done' };

// Those who get money back come first (smallest amount first), then everyone else in group order.
const byBalance = (a, b) => {
  if (a.net > 0 && b.net > 0) return a.net - b.net;
  return (b.net > 0) - (a.net > 0);
};

export default function MemberBalances({ summary }) {
  const { me, usersById } = useApp();
  const members = [...summary.members].sort(byBalance);

  return (
    <section className="settle-card settle-members-card" aria-labelledby="settle-members-title">
      <div className="settle-card__head">
        <h2 className="settle-card__title" id="settle-members-title">
          Member balances
        </h2>
        <span className="settle-count">{members.length} members</span>
      </div>
      <div className="settle-members">
        {members.map(member => {
          const balance = describeBalance(member.net);
          const user = usersById[member.id];
          return (
            <article className="settle-member" key={member.id}>
              <div className="settle-member__top">
                <Avatar user={user} size={28} />
                <div className="settle-member__who">
                  <p className="settle-member__name">
                    {user?.name || 'Member'}
                    {member.id === me.id ? ' (you)' : ''}
                  </p>
                  <p className={`settle-member__state is-${balance.tone}`}>
                    <img src={`assets/${STATE_ICONS[balance.tone]}.svg`} alt="" />
                    {balance.label}
                  </p>
                </div>
                <p className={`settle-member__amount is-${balance.tone}`}>{balance.text}</p>
              </div>
              <p className="settle-member__stats">
                <span>
                  <span>Paid</span>
                  {money(member.paid)}
                </span>
                <span>
                  <span>Fair share</span>
                  {money(member.share)}
                </span>
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
