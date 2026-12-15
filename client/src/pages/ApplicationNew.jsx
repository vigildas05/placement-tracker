import { useNavigate } from 'react-router-dom';
import ApplicationForm from '../components/ApplicationForm';
import { createApplication } from '../services/application.service';

export default function ApplicationNew() {
  const navigate = useNavigate();

  const handleSubmit = async (payload) => {
    const created = await createApplication(payload);
    navigate(`/applications/${created._id}`, { replace: true });
  };

  return (
    <>
      <div className="page-header">
        <h1>Add application</h1>
      </div>
      <ApplicationForm
        submitLabel="Add application"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/applications')}
      />
    </>
  );
}
