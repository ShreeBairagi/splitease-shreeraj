import { useState } from 'react';
import { useApp } from '../../app/AppContext.jsx';
import { groupsApi } from '../../services/groups.js';
import Screen from '../../shell/Screen.jsx';
import DetailsIcon from './DetailsIcon.jsx';
import GroupActivityTab from './GroupActivityTab.jsx';
import GroupBalances from './GroupBalances.jsx';
import { budgetProgress, categoryTotals, expensesOfGroup, memberStats } from './groupDetailsData.js';
import GroupFormModal from './GroupFormModal.jsx';
import GroupHeading from './GroupHeading.jsx';
import GroupMembers from './GroupMembers.jsx';
import GroupRecentExpenses from './GroupRecentExpenses.jsx';
import GroupSpending from './GroupSpending.jsx';
import GroupSummaryCard from './GroupSummaryCard.jsx';
import MembersModal from './MembersModal.jsx';
import { useIsDesktop } from './useIsDesktop.js';
import './group-details.css';
import './group-details-lists.css';

const TABS = [
  ['activity', 'Activity'],
  ['expenses', 'Expenses'],
];

// Group Details: summary, balances, members, spending and recent expenses.
// Desktop shows everything in two columns; mobile splits it into Activity / Expenses tabs.
export default function GroupDetailsPage() {
  const { route, data, me, usersById, navigate, goBack, run, groupBalances } = useApp();
  const isDesktop = useIsDesktop();
  const [tab, setTab] = useState('expenses');
  const [dialog, setDialog] = useState(''); // '', 'edit' or 'members'

  const group = data.groups.find(item => item.id === route.params.id);
  if (!group) {
    return (
      <Screen back>
        <p className="gd-empty gd-missing">This group no longer exists.</p>
        <button className="btn" onClick={() => navigate('/groups')}>
          Back to My Groups
        </button>
      </Screen>
    );
  }

  const members = group.members.map(id => usersById[id]).filter(Boolean);
  const expenses = expensesOfGroup(group, data.expenses);
  const { spent, percent } = budgetProgress(group, expenses);
  const { netBalances, transfers } = groupBalances(group);
  const stats = memberStats(members, expenses, netBalances, me.id);
  // Everyone sees only their own payments: transfers and settlements that involve the signed-in user.
  const myTransfers = transfers.filter(item => item.from === me.id || item.to === me.id);
  const settledCount = data.settlements.filter(
    item => item.groupId === group.id && (item.from === me.id || item.to === me.id),
  ).length;

  const openExpense = expense => navigate(`/expenses/${expense.id}/edit`);
  const addExpense = () => navigate(`/expenses/new?group=${group.id}`);
  const settleUp = () => navigate('/settle');

  const deleteGroup = async () => {
    if (!window.confirm(`Delete ${group.name}? Its expenses, settlements and activity are deleted too.`)) return;
    if (await run(() => groupsApi.remove(group.id))) navigate('/groups');
  };

  const heading = (
    <GroupHeading
      group={group}
      onBack={() => goBack('/groups')}
      onEdit={() => setDialog('edit')}
      onDelete={deleteGroup}
    />
  );

  const mobileHeader = (
    <div className="gd-mobile-header">
      {heading}
      <div className="gd-tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`gd-tabs__tab ${tab === key ? 'is-active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );

  const footer = (
    <>
      <button className="gd-footer__split" onClick={addExpense}>
        <DetailsIcon name="plus" />
        Split expense
      </button>
      <button className="gd-footer__settle" onClick={settleUp}>
        <DetailsIcon name="settle-small" />
        Settle up
      </button>
    </>
  );

  const summary = <GroupSummaryCard group={group} members={members} spent={spent} percent={percent} />;
  const membersButton = (
    <button className="gd-action" onClick={() => setDialog('members')}>
      <DetailsIcon name="invite" />
      Invite Members
    </button>
  );
  const membersCard = <GroupMembers stats={stats} meId={me.id} />;
  const spending = <GroupSpending totals={categoryTotals(expenses)} spent={spent} expenseCount={expenses.length} />;
  const recent = (
    <GroupRecentExpenses group={group} expenses={expenses} onOpenExpense={openExpense} onViewAll={() => navigate('/expenses')} />
  );

  let body;
  if (isDesktop) {
    body = (
      <div className="gd-desktop">
        {heading}
        <div className="gd-desktop__columns">
          <div className="gd-desktop__main">
            {summary}
            <div className="gd-actions">
              <button className="gd-action gd-action--primary" onClick={addExpense}>
                <DetailsIcon name="plus" />
                Add Expense
              </button>
              {membersButton}
              <button className="gd-action" onClick={settleUp}>
                <DetailsIcon name="settle-small" />
                Settle Up
              </button>
            </div>
            {membersCard}
          </div>
          <div className="gd-desktop__side">
            {spending}
            {recent}
          </div>
        </div>
      </div>
    );
  } else if (tab === 'activity') {
    body = (
      <GroupActivityTab
        group={group}
        expenses={expenses}
        transfers={myTransfers}
        settledCount={settledCount}
        usersById={usersById}
        onOpenExpense={openExpense}
        onSettle={settleUp}
      />
    );
  } else {
    body = (
      <div className="gd-stack">
        <GroupBalances me={me} usersById={usersById} transfers={myTransfers} />
        {summary}
        {membersButton}
        {membersCard}
        {spending}
        {recent}
      </div>
    );
  }

  return (
    <Screen
      back={!isDesktop}
      headerExtra={isDesktop ? undefined : mobileHeader}
      footer={isDesktop ? undefined : footer}
    >
      {body}
      {dialog === 'edit' && <GroupFormModal group={group} onClose={() => setDialog('')} />}
      {dialog === 'members' && <MembersModal group={group} onClose={() => setDialog('')} />}
    </Screen>
  );
}
