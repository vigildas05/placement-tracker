import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useFetch from '../hooks/useFetch';
import { getStats } from '../services/application.service';
import { STATUSES, STATUS_COLORS } from '../constants/statuses';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { describeDeadline, formatDate } from '../utils/format';

export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats, loading, error, reload } = useFetch(getStats);

  const renderBody = () => {
    if (loading) return <Loader label="Loading your dashboard…" />;
    if (error) return <ErrorMessage message={error} onRetry={reload} />;
    if (!stats.total) {
      return (
        <EmptyState
          title="No applications yet"
          message="Add your first internship or placement application to start tracking it."
          action={
            <Link to="/applications/new" className="btn btn--primary">
              Add application
            </Link>
          }
        />
      );
    }

    return (
      <>
        <div className="grid grid--stats">
          <StatCard label="Total" value={stats.total} />
          {STATUSES.map((status) => (
            <StatCard
              key={status}
              label={status}
              value={stats.byStatus[status]}
              color={STATUS_COLORS[status]}
            />
          ))}
        </div>

        <section className="section">
          <h2>Upcoming deadlines (next 7 days)</h2>
          {stats.upcomingDeadlines.length === 0 ? (
            <p className="muted">Nothing due in the next week.</p>
          ) : (
            <div className="card">
              <ul className="deadline-list">
                {stats.upcomingDeadlines.map((app) => (
                  <li key={app._id}>
                    <div>
                      <Link to={`/applications/${app._id}`} className="app-card__title">
                        {app.company}
                      </Link>
                      <div className="app-card__meta">{app.role}</div>
                    </div>
                    <div className="status-control">
                      <StatusBadge status={app.status} />
                      <span title={formatDate(app.deadline)}>{describeDeadline(app.deadline)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </>
    );
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Hi {user?.name}, here&apos;s where your applications stand.</p>
        </div>
        <Link to="/applications" className="btn btn--secondary">
          View all applications
        </Link>
      </div>
      {renderBody()}
    </>
  );
}
