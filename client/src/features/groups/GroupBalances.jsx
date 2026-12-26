import Avatar from '../../components/Avatar.jsx';
import { money } from '../../utils/format.js';

// Balance wording is always a zero or positive amount: "You owe" and "Others owe you".
// `transfers` are the suggested payments from shared/balances.js.
export default function GroupBalances({ me, usersById, transfers }) {
  const youOwe = transfers.filter(item => item.from === me.id);
  const owedToYou = transfers.filter(item => item.to === me.id);
  const total = list => list.reduce((sum, item) => sum + item.amount, 0);

  return (
    <>
      <section className="gd-balances">
        <BalanceTotal
          amount={total(youOwe)}
          label="You owe"
          note={youOwe.length ? `To ${youOwe.length} ${youOwe.length === 1 ? 'member' : 'members'}` : 'No outstanding payments'}
        />
        <div className="gd-balances__divider" />
        <BalanceTotal
          amount={total(owedToYou)}
          label="Others owe you"
          note={owedToYou.length ? `From ${owedToYou.length} ${owedToYou.length === 1 ? 'member' : 'members'}` : 'Nothing pending'}
          positive={owedToYou.length > 0}
        />
      </section>
      <OwedList title="You owe" rows={youOwe} otherKey="to" usersById={usersById} />
      <OwedList title="Others owe you" rows={owedToYou} otherKey="from" usersById={usersById} positive />
    </>
  );
}

function BalanceTotal({ amount, label, note, positive }) {
  return (
    <div className="gd-balances__item">
      <strong className={positive ? 'is-positive' : ''}>{money(amount)}</strong>
      <span className="gd-balances__label">{label}</span>
      <span className="gd-balances__note">{note}</span>
    </div>
  );
}

function OwedList({ title, rows, otherKey, usersById, positive }) {
  if (!rows.length) return null;
  return (
    <section className="gd-owed">
      <h2>{title}</h2>
      {rows.map(row => {
        const person = usersById[row[otherKey]];
        return (
          <div className="gd-owed__row" key={`${row.from}-${row.to}`}>
            <Avatar user={person} size={31} />
            <div>
              <strong>{person?.name}</strong>
              <span>Pending settlement</span>
            </div>
            <b className={positive ? 'is-positive' : ''}>{money(row.amount)}</b>
          </div>
        );
      })}
    </section>
  );
}
