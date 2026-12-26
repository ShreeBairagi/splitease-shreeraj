import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import { formatShortDate } from '../expenses/expenseDates.js';
import { summarizeRequest } from '../../../../shared/payments.js';
import Screen from '../../shell/Screen.jsx';
import { money } from '../../utils/format.js';
import { latestReminder, paymentHistory, payableOfSettlement, remindedToday, settleOverview, unpaidCount } from './settleModel.js';
import './settleup.css';

// The Settle Up screen. It only answers: who do I owe, and who owes me?
//   two totals, then a list of people for each (tap one to pay, remind or close),
//   the expenses I paid (who has paid me back), and my past payments.
export default function SettleUpHome() {
  const { data, me, groups, navigate } = useApp();
  const overview = settleOverview(data, me.id);
  const allSettled = overview.owe.length === 0 && overview.owed.length === 0;
  const paidByMe = data.expenses
    .concat(data.paymentRequests || [])
    .filter(item => item.paidBy === me.id)
    .map(item => ({ item, summary: summarizeRequest(item, data) }))
    .filter(entry => entry.summary.rows.length > 0);

  return (
    <Screen>
      <div className="su-page">
        <div>
          <p className="su-eyebrow">SETTLE UP</p>
          <h1 className="su-title">Settle Up</h1>
          <p className="su-sub">Only your own balances are shown here.</p>
        </div>

        <div className="su-totals">
          <div className="su-total">
            <p className="su-total__label">You owe</p>
            <p className="su-total__value">{money(overview.oweTotal)}</p>
            <p className="su-total__text">{countText(overview.owe.length, 'to')}</p>
          </div>
          <div className="su-total">
            <p className="su-total__label">You are owed</p>
            <p className="su-total__value is-green">{money(overview.owedTotal)}</p>
            <p className="su-total__text">{countText(overview.owed.length, 'from')}</p>
          </div>
        </div>

        {allSettled && (
          <p className="su-settled">
            <img src="assets/settle-check-done.svg" alt="" width="18" height="18" />
            You are all settled up.
          </p>
        )}

        <div className="su-columns">
          {overview.owe.length > 0 && (
            <PeopleCard title="You owe" entries={overview.owe} kind="owe" onOpen={id => navigate(`/settle/person/${id}`)} />
          )}
          {overview.owed.length > 0 && (
            <PeopleCard title="You are owed" entries={overview.owed} kind="owed" onOpen={id => navigate(`/settle/person/${id}`)} />
          )}
        </div>

        {paidByMe.length > 0 && <PaidByMe entries={paidByMe} />}
        <History groups={groups} />
      </div>
    </Screen>
  );
}

const countText = (count, word) => (count === 0 ? 'Nothing pending' : `${word} ${count} ${count === 1 ? 'person' : 'people'}`);

// A list of people with how much is unpaid. Tapping a person opens their page.
function PeopleCard({ title, entries, kind, onOpen }) {
  const { data, me, usersById } = useApp();
  return (
    <section className="su-card" aria-label={title}>
      <h2 className="su-card__title">{title}</h2>
      <ul className="su-list">
        {entries.map(entry => {
          const person = usersById[entry.personId];
          const pinged =
            kind === 'owe' &&
            entry.deals.some(deal => {
              const reminder = latestReminder(data, deal.payable.id, me.id);
              return remindedToday(reminder) && reminder.from === entry.personId;
            });
          return (
            <li key={entry.personId}>
              <button className="su-person-row" onClick={() => onOpen(entry.personId)}>
                <Avatar user={person} size={40} />
                <span className="su-person-row__text">
                  <strong>{person?.name || 'Member'}</strong>
                  <span>{unpaidCount(entry.deals.length)}</span>
                  {pinged && <span className="su-person-row__ping">Reminded you</span>}
                </span>
                <span className={`su-person-row__amount ${kind === 'owed' ? 'is-green' : ''}`}>{money(entry.total)}</span>
                <span className="su-person-row__chevron" aria-hidden="true">›</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// "Expenses I paid": how many people have paid me back for each one.
function PaidByMe({ entries }) {
  const { navigate, groups } = useApp();
  return (
    <section className="su-card" aria-label="Expenses I paid">
      <h2 className="su-card__title">Expenses I paid</h2>
      <ul className="su-list">
        {entries.map(({ item, summary }) => {
          const paidCount = summary.rows.filter(row => row.status === 'paid').length;
          const done = paidCount === summary.rows.length;
          const group = groups.find(entry => entry.id === item.groupId);
          return (
            <li key={item.id}>
              <button className="su-person-row" onClick={() => navigate(`/settle/track/${item.id}`)}>
                <span className="su-person-row__text">
                  <strong>{item.title}</strong>
                  <span>
                    {group?.name || 'Payment request'} · {formatShortDate(item.date)}
                  </span>
                </span>
                <span className={`su-progress ${done ? 'is-done' : ''}`}>
                  {paidCount}/{summary.rows.length} paid
                </span>
                <span className="su-person-row__amount">{money(item.amount)}</span>
                <span className="su-person-row__chevron" aria-hidden="true">›</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// "Settlement history": money I paid or received, filtered by group.
function History({ groups }) {
  const { data, me, usersById } = useApp();
  const [groupId, setGroupId] = useState('');
  const history = paymentHistory(data, me.id, { groupId });
  const nameOf = id => (id === me.id ? 'You' : usersById[id]?.name || 'Member');

  return (
    <section className="su-card" aria-label="Settlement history">
      <div className="su-card__head">
        <h2 className="su-card__title">Settlement history</h2>
        <label className="su-select">
          <span className="su-sr">Group</span>
          <select value={groupId} onChange={event => setGroupId(event.target.value)}>
            <option value="">All groups</option>
            {groups.map(group => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
            <option value="none">Payment requests</option>
          </select>
        </label>
      </div>
      {history.length === 0 && <p className="su-empty">No payments yet.</p>}
      <ul className="su-list">
        {history.map(item => {
          const payable = payableOfSettlement(data, item);
          const group = groups.find(entry => entry.id === item.groupId);
          const text =
            item.method === 'outside'
              ? `${nameOf(item.to)} closed ${nameOf(item.from)}'s share (settled outside)`
              : `${nameOf(item.from)} paid ${nameOf(item.to)}`;
          return (
            <li key={item.id} className="su-history">
              <div>
                <p className="su-history__text">{text}</p>
                <p className="su-history__meta">
                  {payable ? `${payable.title} · ` : ''}
                  {group?.name || 'Payment request'} · {formatShortDate(item.date)}
                </p>
              </div>
              <p className={`su-history__amount ${item.to === me.id ? 'is-green' : ''}`}>{money(item.amount)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
