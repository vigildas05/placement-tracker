import { STATUS_COLORS } from '../constants/statuses';

export default function StatusBadge({ status }) {
  return (
    <span className="badge" style={{ '--status-color': STATUS_COLORS[status] }}>
      {status}
    </span>
  );
}
