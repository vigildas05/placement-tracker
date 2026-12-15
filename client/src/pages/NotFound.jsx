import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="auth-page">
      <div className="card empty-state">
        <h1>Page not found</h1>
        <p>The page you are looking for doesn&apos;t exist.</p>
        <Link to="/dashboard" className="btn btn--primary">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
