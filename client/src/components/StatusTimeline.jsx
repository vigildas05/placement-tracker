import { STATUS_COLORS } from '../constants/statuses';
import { formatDateTime } from '../utils/format';

export default function StatusTimeline({ history = [] }) {
  if (history.length === 0) return <p className="muted">No status changes recorded yet.</p>;

  const newestFirst = [...history].reverse();

  return (
    <ol className="timeline">
      {newestFirst.map((entry, index) => (
        <li
          key={`${entry.status}-${entry.changedAt}`}
          className="timeline__item"
          style={{ '--status-color': STATUS_COLORS[entry.status] }}
        >
          <strong>{entry.status}</strong>
          {index === 0 && <span className="muted"> (current)</span>}
          <time className="timeline__date" dateTime={entry.changedAt}>
            {formatDateTime(entry.changedAt)}
          </time>
        </li>
      ))}
    </ol>
  );
}
