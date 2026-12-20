import { money } from '../../utils/format.js';

// The five tiles under the heading. Group totals (spent, equal share) are shared; the rest is only
// the signed-in person's own numbers, shown as zero or positive amounts.
export default function SummaryTiles({ summary, owe, owed }) {
  const noneLeft = summary.transfers.length === 0;
  const pendingText = noneLeft
    ? 'No pending settlements'
    : `${summary.transfers.length} pending settlement${summary.transfers.length === 1 ? '' : 's'}`;

  return (
    <div className="settle-tiles">
      <div className="settle-tile">
        <p className="settle-tile__label">
          <span className="settle-tile__badge">
            <img src="assets/settle-wallet.svg" alt="" />
          </span>
          Total amount spent
        </p>
        <p className="settle-tile__value">{money(summary.totalSpent)}</p>
        <p className="settle-tile__text">
          {summary.expenseCount} group expense{summary.expenseCount === 1 ? '' : 's'}
        </p>
      </div>
      <div className="settle-tile">
        <p className="settle-tile__label">
          <span className="settle-tile__badge">
            <img src="assets/settle-share.svg" alt="" />
          </span>
          Equal share
        </p>
        <p className="settle-tile__value">{money(summary.equalShare)}</p>
        <p className="settle-tile__text">Per member</p>
      </div>
      <div className="settle-tile settle-tile--settle">
        <p className="settle-tile__label">
          <span className="settle-tile__badge">
            <img src="assets/settle-transfer.svg" alt="" />
          </span>
          Your total to settle
        </p>
        <p className={`settle-tile__value ${noneLeft ? 'is-green' : ''}`}>{money(summary.pendingTotal)}</p>
        <p className="settle-tile__text">{pendingText}</p>
      </div>
      <div className="settle-tile settle-tile--plain">
        <p className="settle-tile__label">Total You Owe</p>
        <p className="settle-tile__value">{money(owe)}</p>
        <p className="settle-tile__text">Outstanding across groups</p>
      </div>
      <div className="settle-tile settle-tile--plain settle-tile--owed">
        <p className="settle-tile__label">Total You Are Owed</p>
        <p className="settle-tile__value is-green">{money(owed)}</p>
        <p className="settle-tile__text">Others owe you</p>
      </div>
    </div>
  );
}
