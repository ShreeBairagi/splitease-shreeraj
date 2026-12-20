import { money } from '../../utils/format.js';

// The five tiles under the heading. "You owe" / "Others owe you" are the signed-in person's
// balance in the selected group, shown as zero or positive amounts.
export default function SummaryTiles({ summary, myNet }) {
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
          Total to settle
        </p>
        <p className={`settle-tile__value ${noneLeft ? 'is-green' : ''}`}>{money(summary.pendingTotal)}</p>
        <p className="settle-tile__text">{pendingText}</p>
      </div>
      <div className="settle-tile settle-tile--plain">
        <p className="settle-tile__label">Total You Owe</p>
        <p className="settle-tile__value">{money(Math.max(0, -myNet))}</p>
        <p className="settle-tile__text">Outstanding across groups</p>
      </div>
      <div className="settle-tile settle-tile--plain settle-tile--owed">
        <p className="settle-tile__label">Total You Are Owed</p>
        <p className="settle-tile__value is-green">{money(Math.max(0, myNet))}</p>
        <p className="settle-tile__text">Others owe you</p>
      </div>
    </div>
  );
}
