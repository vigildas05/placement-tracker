import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { deleteApplication, listApplications } from '../services/application.service';
import { STATUSES } from '../constants/statuses';
import ApplicationCard from '../components/ApplicationCard';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { getErrorMessage } from '../utils/format';

export default function Applications() {
  // Filters live in the URL so they survive refresh and back/forward navigation.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(search);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const updateParam = (key, value) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  };

  // Debounce search input before it reaches the URL (and so the API).
  // The ref keeps the timer pointed at the latest updateParam, not a stale closure.
  const searchTimer = useRef(null);
  const updateParamRef = useRef(updateParam);
  updateParamRef.current = updateParam;
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const handleSearchChange = (event) => {
    const { value } = event.target;
    setSearchInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => updateParamRef.current('search', value.trim()), 300);
  };

  const {
    data: applications,
    setData,
    loading,
    error,
    reload,
  } = useFetch(() => listApplications({ status, search, sort }), [status, search, sort]);

  const hasFilters = Boolean(status || search);

  const handleDelete = async (application) => {
    if (!window.confirm(`Delete your application to ${application.company}?`)) return;
    setDeletingId(application._id);
    setActionError('');
    try {
      await deleteApplication(application._id);
      setData((prev) => prev.filter((item) => item._id !== application._id));
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  const clearFilters = () => {
    clearTimeout(searchTimer.current);
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const renderList = () => {
    if (loading) return <Loader label="Loading applications…" />;
    if (error) return <ErrorMessage message={error} onRetry={reload} />;
    if (applications.length === 0) {
      return hasFilters ? (
        <EmptyState
          title="No matching applications"
          message="Try a different search term or status."
          action={
            <button type="button" className="btn btn--secondary" onClick={clearFilters}>
              Clear filters
            </button>
          }
        />
      ) : (
        <EmptyState
          title="No applications yet"
          message="Start tracking your first internship or placement application."
          action={
            <Link to="/applications/new" className="btn btn--primary">
              Add application
            </Link>
          }
        />
      );
    }

    return (
      <div className="grid grid--cards">
        {applications.map((application) => (
          <ApplicationCard
            key={application._id}
            application={application}
            onDelete={handleDelete}
            deleting={deletingId === application._id}
          />
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="page-header">
        <h1>Applications</h1>
        <Link to="/applications/new" className="btn btn--primary">
          + Add application
        </Link>
      </div>

      <div className="toolbar" role="search">
        <input
          className="input"
          type="search"
          placeholder="Search company or role…"
          aria-label="Search by company or role"
          value={searchInput}
          onChange={handleSearchChange}
        />
        <select
          className="input"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => updateParam('status', e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="input"
          aria-label="Sort"
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value === 'newest' ? '' : e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="deadline">Deadline (soonest)</option>
        </select>
      </div>

      {actionError && (
        <div className="mb">
          <ErrorMessage message={actionError} />
        </div>
      )}
      {renderList()}
    </>
  );
}
