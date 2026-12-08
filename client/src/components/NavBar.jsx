import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={
            !token
              ? '/'
              : role === 'admin'
                ? '/admin'
                : role === 'doctor'
                  ? '/doctor'
                  : '/book'
          }
          className="brand-link"
        >
          <span>MediSlot</span>
          <span className="brand-tag">Clinic</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {!token && (
            <>
              <Link to="/" className={isActive('/')}>
                Login
              </Link>
              <Link to="/register" className={isActive('/register')}>
                Register
              </Link>
            </>
          )}
          {token && role === 'patient' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}
          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              Doctor Panel
            </Link>
          )}
          {token && role === 'admin' && (
            <Link to="/admin" className={isActive('/admin')}>
              Admin Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span>{user?.name || user?.email || 'Signed in'}</span>
            {role && <span className="role-chip">{role}</span>}
            <button type="button" className="btn btn-ghost-light" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
