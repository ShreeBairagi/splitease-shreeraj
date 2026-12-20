import { useEffect, useRef } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { money } from '../../utils/format.js';

// The small "Settlement details" card from Figma: which transfers cover everyone's fair share.
// Shows the transfers still to pay, or the completed ones once everything is settled.
export default function SettlementDetailsDialog({ group, summary, onClose }) {
  const { usersById } = useApp();
  const doneButton = useRef(null);
  const transfers = summary.transfers.length ? summary.transfers : summary.completed;
  const total = summary.transfers.length ? summary.pendingTotal : summary.settledTotal;
  const nameOf = id => usersById[id]?.name || 'Member';

  useEffect(() => {
    doneButton.current?.focus();
    const onKeyDown = event => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="settle-dialog-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="settle-dialog" role="dialog" aria-modal="true" aria-labelledby="settle-details-title">
        <p className="settle-dialog__eyebrow">Settle up · {group.name}</p>
        <h2 className="settle-dialog__title" id="settle-details-title">
          Settlement details
        </h2>
        <p className="settle-dialog__text">
          These transfers cover the difference between what each person paid and their{' '}
          {money(summary.equalShare)} fair share.
        </p>
        <div className="settle-dialog__list">
          {transfers.map((item, index) => (
            <div className="settle-dialog__row" key={item.id || `${item.from}-${item.to}-${index}`}>
              <span>
                {nameOf(item.from)} → {nameOf(item.to)}
              </span>
              <strong>{money(item.amount)}</strong>
            </div>
          ))}
        </div>
        <p className="settle-total">
          Total of {transfers.length} transfer{transfers.length === 1 ? '' : 's'}
          <strong>{money(total)}</strong>
        </p>
        <button ref={doneButton} className="settle-button settle-button--primary" onClick={onClose}>
          Done
        </button>
      </section>
    </div>
  );
}
