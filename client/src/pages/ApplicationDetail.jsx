import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import {
  deleteApplication,
  getApplication,
  updateApplicationStatus,
} from '../services/application.service';
import { STATUSES } from '../constants/statuses';
import StatusBadge from '../components/StatusBadge';
import StatusTimeline from '../components/StatusTimeline';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { formatDate, formatStipend, getErrorMessage } from '../utils/format';

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, setData, loading, error, reload } = useFetch(
    () => getApplication(id),
    [id]
  );

  const [pendingStatus, setPendingStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  if (loading) return <Loader label="Loading application…" />;
  if (error) {
    return (
      <div className="stack">
        <ErrorMessage message={error} onRetry={reload} />
        <Link to="/applications">← Back to applications</Link>
      </div>
    );
  }

  const selectedStatus = pendingStatus || application.status;

  const runAction = async (action) => {
    setBusy(true);
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = () =>
    runAction(async () => {
      const updated = await updateApplicationStatus(id, selectedStatus);
      setData(updated);
      setPendingStatus('');
    });

  const handleDelete = () => {
    if (!window.confirm(`Delete your application to ${application.company}?`)) return;
    runAction(async () => {
      await deleteApplication(id);
      navigate('/applications', { replace: true });
    });
  };

  return (
    <>
      <Link to="/applications">← Back to applications</Link>

      <div className="page-header mt">
        <div>
          <h1>{application.company}</h1>
          <p className="muted">{application.role}</p>
        </div>
        <div className="status-control">
          <Link to={`/applications/${id}/edit`} className="btn btn--secondary">
            Edit
          </Link>
          <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={busy}>
            Delete
          </button>
        </div>
      </div>

      {actionError && (
        <div className="mb">
          <ErrorMessage message={actionError} />
        </div>
      )}

      <div className="stack">
        <section className="card">
          <dl className="details">
            <div>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={application.status} />
              </dd>
            </div>
            <div>
              <dt>Deadline</dt>
              <dd>{formatDate(application.deadline)}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{application.location || '—'}</dd>
            </div>
            <div>
              <dt>Stipend</dt>
              <dd>{formatStipend(application.stipend)}</dd>
            </div>
            <div>
              <dt>Job link</dt>
              <dd>
                {application.jobLink ? (
                  <a href={application.jobLink} target="_blank" rel="noopener noreferrer">
                    Open posting ↗
                  </a>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div>
              <dt>Added</dt>
              <dd>{formatDate(application.createdAt)}</dd>
            </div>
          </dl>
          {application.notes && (
            <>
              <h3 className="section">Notes</h3>
              <p className="notes">{application.notes}</p>
            </>
          )}
        </section>

        <section className="card">
          <h2>Update status</h2>
          <div className="status-control">
            <select
              className="input"
              aria-label="New status"
              value={selectedStatus}
              onChange={(e) => setPendingStatus(e.target.value)}
              disabled={busy}
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleStatusUpdate}
              disabled={busy || selectedStatus === application.status}
            >
              {busy ? 'Saving…' : 'Update'}
            </button>
          </div>
        </section>

        <section className="card">
          <h2>Status timeline</h2>
          <StatusTimeline history={application.statusHistory} />
        </section>
      </div>
    </>
  );
}
