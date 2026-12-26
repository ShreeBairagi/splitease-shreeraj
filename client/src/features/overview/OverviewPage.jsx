import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import Screen from '../../shell/Screen.jsx';
import GroupCard from '../groups/GroupCard.jsx';
import GroupFormModal from '../groups/GroupFormModal.jsx';
import { canSeeActivity } from '../activity/visibility.js';
import CategoryDonut from './CategoryDonut.jsx';
import { BalanceOverview, RecentActivity, RecentExpenses } from './RecentLists.jsx';
import StatTiles from './StatTiles.jsx';
import BudgetAlert from '../groups/BudgetAlert.jsx';
import { settleOverview } from '../settlements/settleModel.js';
import './overview.css';

// Overview (dashboard): account-wide balances, the person's groups, spending by category and
// the latest expenses and activity. Everything is worked out from the data in useApp().
export default function OverviewPage() {
  const { data, me, groups, usersById, navigate } = useApp();
  const [creating, setCreating] = useState(false);

  const groupIds = new Set(groups.map(group => group.id));
  const groupsById = Object.fromEntries(groups.map(group => [group.id, group]));
  const expenses = data.expenses.filter(item => groupIds.has(item.groupId));
  const recentExpenses = [...expenses].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4);
  const recentActivity = data.activity.filter(item => canSeeActivity(item, me.id, groupIds)).slice(0, 4);
  // Same numbers as Settle Up: worked out expense by expense for the signed-in person.
  const settle = settleOverview(data, me.id);
  const transfers = [
    ...settle.owe.map(item => ({ from: me.id, to: item.personId, amount: item.total })),
    ...settle.owed.map(item => ({ from: item.personId, to: me.id, amount: item.total })),
  ];
  const balances = {
    owed: settle.owedTotal,
    owe: settle.oweTotal,
    net: Math.round((settle.owedTotal - settle.oweTotal) * 100) / 100,
  };

  const actions = (
    <div className="overview-actions">
      <button className="btn btn--dark" onClick={() => setCreating(true)}>
        <img src="assets/new-group.svg" alt="" width="16" height="16" />
        New Group
      </button>
      <button className="btn btn--primary" onClick={() => navigate('/expenses/new')}>
        <img src="assets/plus.svg" alt="" width="17" height="17" />
        Add Expense
      </button>
    </div>
  );

  return (
    // Phones show the buttons in the header (Figma); desktop shows them beside the heading.
    <Screen showTheme headerExtra={actions} className="overview">
      <div className="overview__heading">
        <div className="overview__intro">
          <span className="overview__eyebrow">ACCOUNT OVERVIEW</span>
          <h1>Hello, {me.name.split(' ')[0]}</h1>
          <p>Here’s your shared expenses summary across all groups.</p>
        </div>
        <div className="overview__heading-actions">{actions}</div>
      </div>

      {groups.map(group => (
        <BudgetAlert key={group.id} group={group} expenses={data.expenses} />
      ))}

      <StatTiles balances={balances} groupCount={groups.length} onViewGroups={() => navigate('/groups')} />

      <div className="overview__row overview__row--main">
        <section className="overview__groups">
          <div className="overview__groups-head">
            <h2>Your Groups</h2>
            <button className="overview-link overview-link--arrow" onClick={() => navigate('/groups')}>
              View all ({groups.length})
              <img src="assets/arrow-right.svg" alt="" width="14" height="14" />
            </button>
          </div>
          {groups.length ? (
            <div className="overview__group-grid">
              {/* phones show two cards (Figma); desktop has room for four */}
              {groups.slice(0, 4).map((group, index) => (
                <div key={group.id} className={`overview__group ${index >= 2 ? 'overview__group--desktop-only' : ''}`}>
                  <GroupCard group={group} />
                </div>
              ))}
            </div>
          ) : (
            <p className="overview-empty">Create your first group to start splitting expenses.</p>
          )}
        </section>
        <CategoryDonut expenses={expenses} onViewBreakdown={() => navigate('/expenses')} />
      </div>

      <div className="overview__row">
        <RecentExpenses expenses={recentExpenses} groupsById={groupsById} onViewAll={() => navigate('/expenses')} />
        <RecentActivity activity={recentActivity} onViewAll={() => navigate('/activity')} />
      </div>

      <div className="overview__row overview__row--balance">
        <BalanceOverview transfers={transfers} me={me} usersById={usersById} onSettle={() => navigate('/settle')} />
        <div className="overview-demo">
          <strong>Demo workspace</strong>
          <p>Explore freely. Trip changes reset on refresh.</p>
        </div>
      </div>

      {creating && <GroupFormModal onClose={() => setCreating(false)} />}
    </Screen>
  );
}
