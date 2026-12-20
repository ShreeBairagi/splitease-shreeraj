import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { requestMemberRows, summarizeRequest } from '../../../shared/payments.js';
import { settlementsApi } from '../../services/settlements.js';
import { money } from '../../utils/format.js';
import FlowScreen, { FlowCard, FlowDivider, FlowLine } from './FlowScreen.jsx';

// Confirms that a member paid the person who paid in cash/UPI outside the app. Nothing is
// transferred: the member's remaining balance for this one request is simply closed.
export default function OutsideSettlementPage({ requestId, memberId }) {
  const { data, me, usersById, run, busy, navigate } = useApp();
  const request = (data.paymentRequests || []).find(item => item.id === requestId);
  const row = request && requestMemberRows(request, data.settlements).find(item => item.memberId === memberId);
  const [closedAmount, setClosedAmount] = useState(0);
  const memberName = usersById[memberId]?.name || 'Member';
  const trackPath = `/settle/track/${requestId}`;

  if (!request || request.paidBy !== me.id || !row) {
    return (
      <FlowScreen
        eyebrow="EXPENSES I PAID"
        title="Not found"
        text="This share is not on an expense you paid."
        actions={
          <button className="settle-flow-button" onClick={() => navigate('/settle')}>
            Back to Settle Up
          </button>
        }
      />
    );
  }

  if (closedAmount > 0) {
    const summary = summarizeRequest(request, data.settlements);
    return (
      <FlowScreen
        eyebrow="EXPENSES I PAID"
        title="Expense updated"
        text={`${request.title} · ${memberName}’s share settled outside`}
        actions={
          <button className="settle-flow-button settle-flow-button--primary" onClick={() => navigate('/settle')}>
            Back to Settle Up
          </button>
        }
      >
        <FlowCard title="Collection summary">
          <FlowLine label={`Closed for ${memberName}`} value={money(closedAmount)} tone="done" />
          <FlowLine label="Paid to you" value={money(summary.collected)} tone="done" />
          <FlowDivider />
          <FlowLine label="Still to collect" value={money(summary.outstanding)} />
        </FlowCard>
      </FlowScreen>
    );
  }

  const confirm = async () => {
    const result = await run(() => settlementsApi.pay(request.id, { from: memberId, method: 'outside' }));
    if (result) setClosedAmount(row.due);
  };

  return (
    <FlowScreen
      eyebrow="EXPENSES I PAID"
      title="Settle outside the app"
      text={`${request.title} · ${memberName}’s share`}
      actions={
        <>
          <button
            className="settle-flow-button settle-flow-button--primary"
            onClick={confirm}
            disabled={busy || row.due === 0}
          >
            Confirm outside settlement
          </button>
          <button className="settle-flow-button" onClick={() => navigate(trackPath)}>
            Cancel
          </button>
        </>
      }
    >
      <FlowCard title={`Close ${memberName}’s request?`}>
        <FlowLine label="Member" value={memberName} />
        <FlowLine label="Expense" value={request.title} />
        <FlowDivider />
        <FlowLine label="Amount to close" value={money(row.due)} />
      </FlowCard>
      <FlowCard title="No money will move">
        <p>
          Only {memberName}’s remaining balance for {request.title} will be marked settled outside SplitEasy.
          Other members’ shares won’t change.
        </p>
      </FlowCard>
    </FlowScreen>
  );
}
