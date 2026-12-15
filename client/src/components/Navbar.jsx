import { Link, NavLink } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <nav className="navbar__inner" aria-label="Main">
        <Link to="/dashboard" className="navbar__brand">
          Placement Tracker
        </Link>
        <div className="navbar__links">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/applications" end>
            Applications
          </NavLink>
          <NavLink to="/applications/new" className="btn btn--primary btn--small">
            + Add
          </NavLink>
          {user && <span className="navbar__user">{user.name}</span>}
          <button type="button" className="btn btn--secondary btn--small" onClick={logout}>
            Log out
          </button>
        </div>
      </nav>
    </header>
  );
}
