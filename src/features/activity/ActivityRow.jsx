import DetailsIcon from '../groups/DetailsIcon.jsx';
import { activityKind } from './activityKind.js';

// One event in the Activity Log: marker, what happened, which group and kind, and the date.
export default function ActivityRow({ item, groupName }) {
  return (
    <div className="activity-row">
      <span className="activity-row__marker">
        <DetailsIcon name="activity" />
      </span>
      <div className="activity-row__text">
        <strong>{item.text}</strong>
        <small>
          {groupName} · {activityKind(item.text)}
        </small>
      </div>
      <time>{item.date}</time>
    </div>
  );
}
