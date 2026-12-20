import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { participantCount } from '../../../shared/payments.js';
import { money } from '../../utils/format.js';
import { memberRow, paymentStatus } from './settleModel.js';

// "Expense payments": shared costs somebody paid for and asked others to pay back.
// Tab 1 lists what the signed-in person still owes, tab 2 the requests they are collecting.
export default function ExpensePayments({ owed, paid }) {
  const { data, me, groups, usersById, navigate } = useApp();
  const [tab, setTab] = useState(owed.length || !paid.length ? 'owed' : 'paid');

  return (
    <section className="settle-requests" aria-labelledby="settle-requests-title">
      <div className="settle-requests__head">
        <h2 className="settle-requests__title" id="settle-requests-title">
          Expense payments
        </h2>
        <p className="settle-requests__text">See what you owe and track expenses you paid for.</p>
      </div>
      <div className="settle-tabs" role="group" aria-label="Expense payment views">
        <button className={`settle-tab ${tab === 'owed' ? 'is-active' : ''}`} onClick={() => setTab('owed')}>
          Pending requests · {owed.length}
        </button>
        <button className={`settle-tab ${tab === 'paid' ? 'is-active' : ''}`} onClick={() => setTab('paid')}>
          Expenses I paid
        </button>
      </div>

      {tab === 'owed' &&
        owed.map(({ request, due }) => (
          <RequestRow
            key={request.id}
            title={request.title}
            text={`${sourceLabel(request, groups)} · ${usersById[request.paidBy]?.name || 'A member'} paid ${money(request.amount)} · split among ${participantCount(request)}`}
            amount={`${money(due)} due`}
            status={paymentStatus(memberRow(request, me.id, data))}
            button="Pay"
            onView={() => navigate(`/settle/request/${request.id}`)}
          />
        ))}
      {tab === 'paid' &&
        paid.map(({ request, summary }) => (
          <div className="settle-request-item" key={request.id}>
            <RequestRow
              title={request.title}
              text={`${sourceLabel(request, groups)} · You paid ${money(request.amount)} · split among ${participantCount(request)}`}
              amount={summary.outstanding > 0 ? `${money(summary.outstanding)} to collect` : 'All collected'}
              status={summary.outstanding === 0 ? 'Paid' : summary.collected > 0 ? 'Part paid' : 'Pending'}
              done={summary.outstanding === 0}
              button="Details"
              onView={() => navigate(`/settle/track/${request.id}`)}
            />
            <ul className="settle-people" aria-label={`Who paid for ${request.title}`}>
              {summary.rows.map(row => (
                <li className="settle-people__row" key={row.memberId}>
                  <span className="settle-people__name">{usersById[row.memberId]?.name || 'Member'}</span>
                  <span className={`settle-people__tag is-${row.status}`}>{PERSON_STATUS[row.status]}</span>
                  <span className="settle-people__amount">
                    {row.due > 0 ? `${money(row.due)} due` : money(row.paid)}
                  </span>
                  {row.due > 0 && (
                    <button
                      className="settle-people__action"
                      onClick={() => navigate(`/settle/track/${request.id}/outside/${row.memberId}`)}
                    >
                      Mark as settled outside
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      {tab === 'owed' && !owed.length && <p className="settle-requests__text">Nothing to pay right now.</p>}
      {tab === 'paid' && !paid.length && <p className="settle-requests__text">You have not paid for any shared expense yet.</p>}
    </section>
  );
}

// Where a payment comes from: the group of an expense, or "Payment request".
const sourceLabel = (request, groups) =>
  request.groupId ? groups.find(group => group.id === request.groupId)?.name || 'Group expense' : 'Payment request';

const PERSON_STATUS = { paid: 'Paid', partial: 'Part paid', unpaid: 'Pending' };

function RequestRow({ title, text, amount, status, done, button = 'View request', onView }) {
  return (
    <div className="settle-request">
      <div className="settle-request__info">
        <h3 className="settle-request__title">{title}</h3>
        <p className="settle-request__text">{text}</p>
      </div>
      <div className="settle-request__action">
        <div>
          <p className="settle-request__due">{amount}</p>
          <p className={`settle-request__status ${done ? 'is-done' : ''}`}>{status}</p>
        </div>
        <button className="settle-pill-button" onClick={onView}>
          {button}
        </button>
      </div>
    </div>
  );
}
