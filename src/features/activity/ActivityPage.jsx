import { useApp } from '../../app/AppContext.jsx';
import Screen from '../../shell/Screen.jsx';
import ActivityRow from './ActivityRow.jsx';
import { canSeeActivity } from './visibility.js';
import './activity.css';

// Activity Log: events from all of the user's groups, newest first.
// The server adds new events to the top of data.activity, so the list order is already right.
export default function ActivityPage() {
  const { data, groups, me, navigate } = useApp();

  const groupNames = Object.fromEntries(groups.map(group => [group.id, group.name]));
  // Events with `userIds` (a payment or reminder between members) are only for those people.
  // Everything else (expense added, over budget, group changes) is for the whole group.
  const groupIds = new Set(groups.map(group => group.id));
  const events = data.activity.filter(item => canSeeActivity(item, me.id, groupIds));

  return (
    <Screen>
      <div className="activity-page">
        <div className="activity-page__heading">
          <h1>Activity Log</h1>
          <button className="activity-page__back" aria-label="Back to Overview" onClick={() => navigate('/')}>
            <span className="icon icon--back" />
          </button>
          <p>A chronological feed of expenses, payments, and member changes.</p>
        </div>

        <section className="activity-card">
          <h2>Recent Events</h2>
          {events.length ? (
            events.map(item => <ActivityRow key={item.id} item={item} groupName={groupNames[item.groupId] || 'Payment request'} />)
          ) : (
            <p className="activity-card__empty">Nothing has happened yet. Add an expense to start the log.</p>
          )}
        </section>
      </div>
    </Screen>
  );
}
