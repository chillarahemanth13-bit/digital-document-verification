import { Link, useNavigate } from 'react-router-dom';
import { LuFileCheck2, LuLogOut, LuMoon, LuSun, LuUser } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="navbar-brand-icon" aria-hidden="true">
            <LuFileCheck2 size={18} />
          </span>
          <span>DocVerify</span>
        </Link>

        <nav className="navbar-actions" aria-label="Main navigation">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title={theme === 'light' ? 'Dark theme' : 'Light theme'}
          >
            {theme === 'light' ? <LuMoon size={18} /> : <LuSun size={18} />}
          </button>

          {user ? (
            <>
              <Link to="/dashboard" className="navbar-user-badge">
                <LuUser size={15} />
                <span className="navbar-user-name">{user.name}</span>
                <span className="navbar-role">({user.role})</span>
              </Link>
              <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                <LuLogOut size={16} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
