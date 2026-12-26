import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import { formatShortDate } from '../expenses/expenseDates.js';
import Screen from '../../shell/Screen.jsx';
import { money } from '../../utils/format.js';
import RemindButton from './RemindButton.jsx';
import { dealsWith, latestReminder, remindedToday } from './settleModel.js';
import './settleup.css';

// Settle Up with ONE person: what is unpaid between the two of you, and what is already paid.
//   Unpaid tab   things you owe them (Pay) and things they owe you (Remind, Close)
//   Paid tab     expenses that are fully paid, in either direction
export default function PersonPage({ personId }) {
  const { data, me, usersById, navigate, goBack } = useApp();
  const [tab, setTab] = useState('unpaid');
  const person = usersById[personId];

  if (!person || personId === me.id) {
    return (
      <Screen back>
        <p className="su-empty">This person is not part of your settle up.</p>
        <button className="su-button su-button--primary" onClick={() => navigate('/settle')}>
          Back to Settle Up
        </button>
      </Screen>
    );
  }

  const deals = dealsWith(data, me.id, personId);
  const unpaid = deals.filter(item => item.row.due > 0);
  const paid = deals.filter(item => item.row.due === 0 && item.row.paid > 0);
  const oweTotal = sum(unpaid.filter(item => item.direction === 'owe'));
  const owedTotal = sum(unpaid.filter(item => item.direction === 'owed'));
  const net = Math.round((owedTotal - oweTotal) * 100) / 100;
  const first = person.name.split(' ')[0];

  // One headline: who owes whom after setting the two directions against each other.
  const headline = net > 0 ? `${first} owes you` : net < 0 ? `You owe ${first}` : `You and ${first}`;
  const list = tab === 'unpaid' ? unpaid : paid;

  return (
    <Screen back>
      <div className="su-person">
        <button className="su-back" onClick={() => goBack('/settle')} aria-label="Back to Settle Up">
          <span className="icon icon--back" />
        </button>
        <div className="su-person__hero">
          <Avatar user={person} size={72} />
          <p className="su-person__line">{headline}</p>
          <p className={`su-person__amount ${net > 0 ? 'is-green' : ''}`}>{money(Math.abs(net))}</p>
          {net === 0 && unpaid.length === 0 && <p className="su-person__note">All settled</p>}
          {unpaid.length > 0 && oweTotal > 0 && owedTotal > 0 && (
            <p className="su-person__note">
              You owe {money(oweTotal)} and {first} owes you {money(owedTotal)}
            </p>
          )}
        </div>

        <div className="su-chips" role="group" aria-label="Show">
          <button className={`su-chip ${tab === 'unpaid' ? 'is-active' : ''}`} onClick={() => setTab('unpaid')}>
            Unpaid
          </button>
          <button className={`su-chip ${tab === 'paid' ? 'is-active' : ''}`} onClick={() => setTab('paid')}>
            Paid
          </button>
        </div>

        {list.length === 0 && (
          <p className="su-empty">{tab === 'unpaid' ? 'Nothing is unpaid between you.' : 'Nothing has been fully paid yet.'}</p>
        )}
        <ul className="su-list">
          {list.map(item => (
            <DealRow key={`${item.direction}-${item.payable.id}`} item={item} person={person} unpaidTab={tab === 'unpaid'} />
          ))}
        </ul>
      </div>
    </Screen>
  );
}

const sum = list => list.reduce((total, item) => total + item.row.due, 0);

// One expense between you and the person.
function DealRow({ item, person, unpaidTab }) {
  const { data, me, groups, navigate } = useApp();
  const { direction, payable, row } = item;
  const group = groups.find(entry => entry.id === payable.groupId);
  const first = person.name.split(' ')[0];
  const reminder = direction === 'owe' ? latestReminder(data, payable.id, me.id) : null;
  const nudged = reminder && remindedToday(reminder) && reminder.from === person.id;

  const who = direction === 'owe' ? `${first} paid ${money(payable.amount)}` : `You paid ${money(payable.amount)}`;
  const where = group ? group.name : 'Payment request';
  const state =
    row.status === 'paid'
      ? 'Paid'
      : row.status === 'partial'
        ? `Part paid · ${money(row.paid)} of ${money(row.share)}`
        : direction === 'owe'
          ? 'Unpaid'
          : `${first} has not paid`;

  return (
    <li className="su-deal">
      <div className="su-deal__main">
        <p className="su-deal__title">{payable.title}</p>
        <p className="su-deal__meta">
          {formatShortDate(payable.date)} · {where}
        </p>
        <p className="su-deal__meta">{who}</p>
        <p className={`su-deal__state ${row.status === 'paid' ? 'is-green' : ''}`}>{state}</p>
        {nudged && <p className="su-deal__ping">{first} reminded you to pay</p>}
      </div>
      <div className="su-deal__side">
        <p className="su-deal__amount">{money(unpaidTab ? row.due : row.share)}</p>
        {unpaidTab && direction === 'owe' && (
          <button className="su-button su-button--primary" onClick={() => navigate(`/settle/request/${payable.id}`)}>
            Pay
          </button>
        )}
        {unpaidTab && direction === 'owed' && (
          <div className="su-deal__buttons">
            <RemindButton payableId={payable.id} toId={person.id} />
            <button className="su-button" onClick={() => navigate(`/settle/track/${payable.id}/outside/${person.id}`)}>
              Close
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
