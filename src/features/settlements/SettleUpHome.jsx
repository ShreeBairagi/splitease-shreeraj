import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { summarizeGroup } from '../../../shared/balances.js';
import Screen from '../../shell/Screen.jsx';
import ExpensePayments from './ExpensePayments.jsx';
import GroupHeading from './GroupHeading.jsx';
import MyBalance from './MyBalance.jsx';
import SettlementDetailsDialog from './SettlementDetailsDialog.jsx';
import SettlementRecords from './SettlementRecords.jsx';
import SummaryTiles from './SummaryTiles.jsx';
import { mySummary, requestsForPerson } from './settleModel.js';
import './settlements.css';

// What the person owes / is owed in all their groups together (zero or positive amounts).
function totalsAcrossGroups(groups, data, meId) {
  let owe = 0;
  let owed = 0;
  for (const group of groups) {
    const net = summarizeGroup({ group, expenses: data.expenses, settlements: data.settlements }).members.find(
      member => member.id === meId,
    )?.net;
    if (net < 0) owe -= net;
    if (net > 0) owed += net;
  }
  return { owe, owed };
}

// The Settle Up screen: payment requests, then balances and settlement records of one group.
export default function SettleUpHome({ detailsOpen }) {
  const { data, me, groups, navigate } = useApp();
  const [selectedId, setSelectedId] = useState('');
  const group = groups.find(item => item.id === selectedId) || groups[0];

  const { owed, paid } = requestsForPerson({
    data,
    meId: me.id,
  });
  const showRequests = owed.length > 0 || paid.length > 0;

  // Everything below is the signed-in person's own view of the selected group.
  const summary = group && mySummary(summarizeGroup({ group, expenses: data.expenses, settlements: data.settlements }), me.id);
  const totals = totalsAcrossGroups(groups, data, me.id);

  return (
    <Screen>
      <div className="settle-page">
        {showRequests && (
          <>
            <div>
              <p className="settle-eyebrow">PAYMENTS</p>
              <h1 className="settle-title">Settle Up</h1>
            </div>
            <ExpensePayments owed={owed} paid={paid} />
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
            <SummaryTiles summary={summary} owe={totals.owe} owed={totals.owed} />
            <div className="settle-columns">
              <MyBalance summary={summary} />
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
