import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { summarizeGroup } from '../../../shared/balances.js';
import Screen from '../../shell/Screen.jsx';
import ExpensePayments from './ExpensePayments.jsx';
import GroupHeading from './GroupHeading.jsx';
import MemberBalances from './MemberBalances.jsx';
import SettlementDetailsDialog from './SettlementDetailsDialog.jsx';
import SettlementRecords from './SettlementRecords.jsx';
import SummaryTiles from './SummaryTiles.jsx';
import { requestsForPerson } from './settleModel.js';
import './settlements.css';

// The Settle Up screen: payment requests, then balances and settlement records of one group.
export default function SettleUpHome({ detailsOpen }) {
  const { data, me, groups, navigate } = useApp();
  const [selectedId, setSelectedId] = useState('');
  const group = groups.find(item => item.id === selectedId) || groups[0];

  const { owed, paid } = requestsForPerson({
    requests: data.paymentRequests || [],
    settlements: data.settlements,
    meId: me.id,
  });
  // Requests with nothing left to pay or collect are tucked away (the "completed" Figma frames).
  const openPaid = paid.filter(item => item.summary.outstanding > 0);
  const showRequests = owed.length > 0 || openPaid.length > 0;

  const summary = group && summarizeGroup({ group, expenses: data.expenses, settlements: data.settlements });
  const myNet = summary?.members.find(member => member.id === me.id)?.net || 0;

  return (
    <Screen>
      <div className="settle-page">
        {showRequests && (
          <>
            <div>
              <p className="settle-eyebrow">PAYMENTS</p>
              <h1 className="settle-title">Settle Up</h1>
            </div>
            <ExpensePayments owed={owed} paid={openPaid} />
          </>
        )}
        {group ? (
          <>
            <GroupHeading
              eyebrow="TRIP BALANCES"
              title={showRequests ? 'Group balances' : 'Settle Up'}
              groups={groups}
              group={group}
              onChange={setSelectedId}
              asPageTitle={!showRequests}
            />
            <SummaryTiles summary={summary} myNet={myNet} />
            <div className="settle-columns">
              <MemberBalances summary={summary} />
              <SettlementRecords group={group} summary={summary} />
            </div>
          </>
        ) : (
          <>
            {!showRequests && <h1 className="settle-title">Settle Up</h1>}
            <p className="settle-requests__text">Join or create a group to see group balances here.</p>
          </>
        )}
      </div>
      {detailsOpen && group && (
        <SettlementDetailsDialog group={group} summary={summary} onClose={() => navigate('/settle')} />
      )}
    </Screen>
  );
}
