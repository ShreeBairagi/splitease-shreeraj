import Screen from '../../shell/Screen.jsx';
import ExpensesCard from './ExpensesCard.jsx';
import PeopleCard from './PeopleCard.jsx';
import { useSavedData } from './useSavedData.js';
import './saved.css';

// People and expenses stored in MongoDB through the server/ API. They survive a page refresh.
// The other screens still use the mock server.
export default function SavedPage() {
  const { people, expenses, status, error, busy, run, retry } = useSavedData();

  return (
    <Screen>
      <div className="saved-page">
        <h1>Saved Data</h1>
        <p className="saved-page__intro">People and expenses saved in the database.</p>

        {error && (
          <div className="saved-error" role="alert">
            <span>{error}</span>
            {status === 'failed' && (
              <button className="btn" onClick={retry}>
                Try again
              </button>
            )}
          </div>
        )}
        {status === 'loading' && <p role="status">Loading people and expenses…</p>}
        {status === 'ready' && (
          <div className="saved-page__columns">
            <PeopleCard people={people} busy={busy} run={run} />
            <ExpensesCard people={people} expenses={expenses} busy={busy} run={run} />
          </div>
        )}
      </div>
    </Screen>
  );
}
