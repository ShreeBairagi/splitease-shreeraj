import { useApp } from '../../app/AppContext.jsx';
import Avatar from '../../components/Avatar.jsx';
import { settlementsApi } from '../../services/settlements.js';
import { money } from '../../utils/format.js';
import { describeRecords } from './balanceText.js';

// "Settlement Records": the transfers still to be paid (suggested) followed by the ones already
// recorded. "Mark as Settled" records every suggested transfer; it does not move real money.
export default function SettlementRecords({ group, summary }) {
  const { run, busy, navigate } = useApp();
  const pending = summary.transfers;
  const completed = summary.completed;
  const text = describeRecords({
    pendingCount: pending.length,
    completedCount: completed.length,
    memberCount: group.members.length,
  });
  const allDone = pending.length === 0 && completed.length > 0;

  const markSettled = () => run(() => settlementsApi.settleAll(group.id));

  return (
    <section className="settle-card settle-records-card" aria-labelledby="settle-records-title">
      <div>
        <h2 className="settle-card__title" id="settle-records-title">
          Settlement Records
        </h2>
        <p className="settle-records__sub">{text.title}</p>
        <p className="settle-records__text">{text.text}</p>
      </div>
      <div className="settle-chips">
        <span className={`settle-count ${pending.length ? '' : 'settle-count--muted'}`}>
          <img src="assets/settle-clock.svg" alt="" />
          {pending.length} pending
        </span>
        <span className={`settle-count ${completed.length ? 'settle-count--done' : 'settle-count--muted'}`}>
          <img src={completed.length ? 'assets/settle-check-done.svg' : 'assets/settle-check-muted.svg'} alt="" />
          {completed.length} completed
        </span>
      </div>

      <div className="settle-list">
        {pending.map(item => (
          <TransferRow key={`${item.from}-${item.to}`} transfer={item} status="Pending" />
        ))}
        {completed.map(item => (
          <TransferRow key={item.id} transfer={item} status="Completed" done />
        ))}
      </div>

      <p className="settle-total">
        {allDone ? 'Total settled' : 'Total to settle'}
        <strong className={allDone ? 'is-done' : ''}>
          {money(allDone ? summary.settledTotal : summary.pendingTotal)}
        </strong>
      </p>
      {pending.length > 0 && (
        <p className="settle-records__hint">Confirm each transfer with both members before marking it settled.</p>
      )}
      <div className="settle-actions">
        <button className="settle-button" onClick={() => navigate('/settle/details')}>
          View settlement details
        </button>
        {pending.length > 0 && (
          <button className="settle-button settle-button--primary" onClick={markSettled} disabled={busy}>
            <img src="assets/settle-check-button.svg" alt="" />
            Mark as Settled
          </button>
        )}
      </div>
    </section>
  );
}

function TransferRow({ transfer, status, done }) {
  const { usersById } = useApp();
  const person = (id, role) => (
    <div className="settle-row__person">
      <Avatar user={usersById[id]} size={22} />
      <div>
        <p className="settle-row__name">{usersById[id]?.name || 'Member'}</p>
        <p className="settle-row__role">{role}</p>
      </div>
    </div>
  );

  return (
    <div className="settle-row">
      <div className="settle-row__pair">
        {person(transfer.from, 'Pays')}
        <img className="settle-row__arrow" src="assets/settle-arrow.svg" alt="to" />
        {person(transfer.to, 'Receives')}
      </div>
      <div className="settle-row__money">
        <p className="settle-row__amount">{money(transfer.amount)}</p>
        <p className={`settle-row__status ${done ? 'is-done' : ''}`}>{status}</p>
      </div>
    </div>
  );
}
