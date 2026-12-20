import { useApp } from '../../app/AppContext.jsx';
import { settlementsApi } from '../../services/settlements.js';
import { latestReminder, remindedToday } from './settleModel.js';

// "Remind" (ping): the person who is owed nudges one member to pay. A member can be reminded
// once per expense per day; afterwards the button reads "Reminded".
export default function RemindButton({ payableId, toId }) {
  const { data, me, run, busy } = useApp();
  const done = remindedToday(latestReminder(data, payableId, toId));
  return (
    <button
      className="su-button"
      disabled={busy || done}
      onClick={() => run(() => settlementsApi.remind(payableId, { from: me.id, to: toId }))}
    >
      {done ? 'Reminded' : 'Remind'}
    </button>
  );
}
