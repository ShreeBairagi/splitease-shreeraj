import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { describeSplit, requestMemberRows } from '../../../shared/payments.js';
import { settlementsApi } from '../../services/settlements.js';
import { money } from '../../utils/format.js';
import FlowScreen, { FlowCard, FlowDivider, FlowLine } from './FlowScreen.jsx';
import { parsePartAmount } from './partAmount.js';

// The payer's side of a payment request: "Pay in full" or "Pay part" of what they still owe.
// After paying, the same screen shows "Partial payment recorded" or "Paid in full".
export default function PayRequestPage({ requestId }) {
  const { data, me, usersById, run, busy } = useApp();
  const request = (data.paymentRequests || []).find(item => item.id === requestId);
  const row = request && requestMemberRows(request, data.settlements).find(item => item.memberId === me.id);
  const [mode, setMode] = useState('full');
  const [typed, setTyped] = useState('');
  const [justPaid, setJustPaid] = useState(0);

  if (!request || !row) {
    return (
      <FlowScreen
        eyebrow="PAYMENT REQUEST"
        title="Nothing to pay"
        text="This request does not include a share for you."
        actions={<BackToSettleButton primary />}
      />
    );
  }

  const payer = usersById[request.paidBy]?.name || 'A member';
  const subtitle = `${payer} paid ${money(request.amount)} · ${describeSplit(request)}`;
  const part = parsePartAmount(typed, row.due);
  const amount = mode === 'full' ? row.due : part.amount;
  const canPay = row.due > 0 && !busy && (mode === 'full' || part.valid);

  if (row.due === 0 || justPaid > 0) {
    return (
      <PaidResult
        request={request}
        row={row}
        justPaid={justPaid}
        subtitle={subtitle}
        onPayMore={() => {
          setJustPaid(0);
          setMode('full');
        }}
      />
    );
  }

  const pay = async () => {
    const result = await run(() => settlementsApi.pay(request.id, { from: me.id, amount, method: 'app' }));
    if (result) setJustPaid(amount);
  };

  return (
    <FlowScreen
      eyebrow="PAYMENT REQUEST"
      title={request.title}
      text={subtitle}
      actions={
        <>
          <button className="settle-flow-button settle-flow-button--primary" disabled={!canPay} onClick={pay}>
            Pay {money(amount)}
          </button>
          <p className="settle-flow__note">This payment applies only to {request.title}.</p>
        </>
      }
    >
      <FlowCard title="Your balance">
        <FlowLine label="Your share" value={money(row.share)} />
        <FlowLine label="Already paid" value={money(row.paid)} />
        <FlowDivider />
        <FlowLine label="Still due" value={money(row.due)} />
      </FlowCard>
      <FlowCard title="Payment amount">
        <div className="settle-mode" role="group" aria-label="Payment amount">
          <button className={mode === 'full' ? 'is-active' : ''} onClick={() => setMode('full')}>
            Pay in full
          </button>
          <button className={mode === 'part' ? 'is-active' : ''} onClick={() => setMode('part')}>
            Pay part
          </button>
        </div>
        {mode === 'full' ? (
          <>
            <FlowDivider />
            <FlowLine label="Amount to pay" value={money(row.due)} />
            <p className="settle-flow__hint">This clears your share of {request.title}.</p>
          </>
        ) : (
          <>
            <label className="settle-flow__field-label" htmlFor="settle-part-amount">
              Amount to pay
            </label>
            <div className="settle-amount-field">
              <span>₹</span>
              <input
                id="settle-part-amount"
                inputMode="decimal"
                placeholder="0"
                value={typed}
                onChange={event => setTyped(event.target.value)}
                autoFocus
              />
            </div>
            <p className={`settle-flow__hint ${typed && !part.valid ? 'is-error' : ''}`}>
              Enter an amount under {money(row.due)}.
            </p>
            <FlowDivider />
            <FlowLine label="Remaining after payment" value={money(part.valid ? row.due - part.amount : row.due)} />
          </>
        )}
      </FlowCard>
    </FlowScreen>
  );

}

function BackToSettleButton({ primary }) {
  const { navigate } = useApp();
  return (
    <button
      className={`settle-flow-button ${primary ? 'settle-flow-button--primary' : ''}`}
      onClick={() => navigate('/settle')}
    >
      Back to Settle Up
    </button>
  );
}

// Result screens: "Partial payment recorded" (still something due) or "Paid in full".
function PaidResult({ request, row, justPaid, subtitle, onPayMore }) {
  const { navigate } = useApp();
  const full = row.due === 0;

  return (
    <FlowScreen
      eyebrow="PAYMENT REQUEST"
      title={full ? 'Paid in full' : 'Partial payment recorded'}
      text={subtitle}
      actions={
        <>
          {!full && (
            <button className="settle-flow-button settle-flow-button--primary" onClick={onPayMore}>
              Pay the remaining {money(row.due)}
            </button>
          )}
          <button className="settle-flow-button" onClick={() => navigate('/settle')}>
            Back to Settle Up
          </button>
        </>
      }
    >
      <FlowCard title={request.title}>
        {justPaid > 0 && <FlowLine label="Paid just now" value={money(justPaid)} tone="done" />}
        <FlowLine label="Your share" value={money(row.share)} />
        <FlowLine label="Paid so far" value={money(row.paid)} />
        <FlowDivider />
        <FlowLine label="Still due" value={money(row.due)} />
      </FlowCard>
    </FlowScreen>
  );
}
