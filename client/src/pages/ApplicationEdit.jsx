import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import ApplicationForm, { toFormValues } from '../components/ApplicationForm';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { getApplication, updateApplication } from '../services/application.service';

export default function ApplicationEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, loading, error, reload } = useFetch(() => getApplication(id), [id]);

  const handleSubmit = async (payload) => {
    await updateApplication(id, payload);
    navigate(`/applications/${id}`, { replace: true });
  };

  const renderBody = () => {
    if (loading) return <Loader label="Loading application…" />;
    if (error) {
      return (
        <div className="stack">
          <ErrorMessage message={error} onRetry={reload} />
          <Link to="/applications">← Back to applications</Link>
        </div>
      );
    }
    return (
      <ApplicationForm
        initialValues={toFormValues(application)}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/applications/${id}`)}
      />
    );
  };

  return (
    <>
      <div className="page-header">
        <h1>Edit application</h1>
      </div>
      {renderBody()}
    </>
  );
}
