import { useApp } from '../../app/AppContext.jsx';
import { describeSplit, summarizeRequest } from '../../../../shared/payments.js';
import { money } from '../../utils/format.js';
import './settleup.css';
import FlowScreen, { FlowCard, FlowDivider, FlowLine } from './FlowScreen.jsx';
import RemindButton from './RemindButton.jsx';
import { findRequest } from './settleModel.js';

const TAGS = { paid: 'Paid', partial: 'Part paid', unpaid: 'Pending' };

// "Expenses I paid": the person who paid sees who has paid them back and can close a share that
// was settled outside SplitEasy.
export default function TrackRequestPage({ requestId }) {
  const { data, me, usersById, navigate } = useApp();
  const request = findRequest(data, requestId);
  const backButton = (
    <button className="settle-flow-button" onClick={() => navigate('/settle')}>
      Back to Settle Up
    </button>
  );

  if (!request || request.paidBy !== me.id) {
    return (
      <FlowScreen eyebrow="EXPENSES I PAID" title="Not found" text="You did not pay for this expense." actions={backButton} />
    );
  }

  const summary = summarizeRequest(request, data);
  const nameOf = id => usersById[id]?.name || 'Member';

  return (
    <FlowScreen
      eyebrow="EXPENSES I PAID"
      title={request.title}
      text={`You paid ${money(request.amount)} · ${describeSplit(request)}`}
      actions={backButton}
    >
      <FlowCard title="Collection summary">
        <FlowLine label="Expected from others" value={money(summary.expected)} />
        <FlowLine label="Paid to you" value={money(summary.collected)} tone="done" />
        <FlowDivider />
        <FlowLine label="Still to collect" value={money(summary.outstanding)} />
      </FlowCard>
      <FlowCard title="Member shares">
        <div className="settle-share">
          <div className="settle-share__who">
            <p className="settle-share__name">{nameOf(me.id)} (you)</p>
            <p className="settle-share__text">{money(summary.payerShare)} · Your own share</p>
          </div>
          <span className="settle-share__tag">Covered</span>
        </div>
        {summary.rows.map(row => (
          <div key={row.memberId} style={{ display: 'contents' }}>
            <FlowDivider />
            <div className="settle-share">
              <div className="settle-share__who">
                <p className="settle-share__name">{nameOf(row.memberId)}</p>
                <p className="settle-share__text">
                  {money(row.share)} share · {row.due > 0 ? `${money(row.due)} due` : `${money(row.paid)} paid`}
                </p>
              </div>
              <span className={`settle-share__tag is-${row.status === 'paid' ? 'paid' : 'unpaid'}`}>
                {TAGS[row.status]}
              </span>
              {row.due > 0 && (
                <div className="su-deal__buttons">
                  <RemindButton payableId={request.id} toId={row.memberId} />
                  <button
                    className="su-button"
                    onClick={() => navigate(`/settle/track/${request.id}/outside/${row.memberId}`)}
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </FlowCard>
    </FlowScreen>
  );
}
