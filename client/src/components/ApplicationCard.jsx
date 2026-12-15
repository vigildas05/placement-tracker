import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { formatDate } from '../utils/format';

export default function ApplicationCard({ application, onDelete, deleting }) {
  const { _id, company, role, location, status, deadline } = application;

  return (
    <article className="card app-card">
      <div className="app-card__header">
        <div>
          <Link to={`/applications/${_id}`} className="app-card__title">
            {company}
          </Link>
          <div className="app-card__meta">{role}</div>
        </div>
        <StatusBadge status={status} />
      </div>
      <div className="app-card__meta">
        {location && <div>📍 {location}</div>}
        <div>Deadline: {formatDate(deadline)}</div>
      </div>
      <div className="app-card__actions">
        <Link to={`/applications/${_id}/edit`} className="btn btn--secondary btn--small">
          Edit
        </Link>
        <button
          type="button"
          className="btn btn--danger btn--small"
          onClick={() => onDelete(application)}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </article>
  );
}
