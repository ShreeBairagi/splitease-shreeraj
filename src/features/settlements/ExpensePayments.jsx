import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { participantCount } from '../../../shared/payments.js';
import { money } from '../../utils/format.js';
import { memberRow, paymentStatus } from './settleModel.js';

// "Expense payments": shared costs somebody paid for and asked others to pay back.
// Tab 1 lists what the signed-in person still owes, tab 2 the requests they are collecting.
export default function ExpensePayments({ owed, paid }) {
  const { data, me, usersById, navigate } = useApp();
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
            text={`Requested by ${usersById[request.paidBy]?.name || 'a member'} · ${money(request.amount)} split among ${participantCount(request)}`}
            amount={`${money(due)} due`}
            status={paymentStatus(memberRow(request, me.id, data.settlements))}
            onView={() => navigate(`/settle/request/${request.id}`)}
          />
        ))}
      {tab === 'paid' &&
        paid.map(({ request, summary }) => (
          <RequestRow
            key={request.id}
            title={request.title}
            text={`You paid ${money(request.amount)} · split among ${participantCount(request)}`}
            amount={`${money(summary.outstanding)} to collect`}
            status={summary.collected > 0 ? 'Partly paid' : 'Unpaid'}
            onView={() => navigate(`/settle/track/${request.id}`)}
          />
        ))}
      {tab === 'owed' && !owed.length && <p className="settle-requests__text">Nothing to pay right now.</p>}
      {tab === 'paid' && !paid.length && <p className="settle-requests__text">No open expenses to collect.</p>}
    </section>
  );
}

function RequestRow({ title, text, amount, status, onView }) {
  return (
    <div className="settle-request">
      <div className="settle-request__info">
        <h3 className="settle-request__title">{title}</h3>
        <p className="settle-request__text">{text}</p>
      </div>
      <div className="settle-request__action">
        <div>
          <p className="settle-request__due">{amount}</p>
          <p className="settle-request__status">{status}</p>
        </div>
        <button className="settle-pill-button" onClick={onView}>
          View request
        </button>
      </div>
    </div>
  );
}
