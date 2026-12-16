import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuFileCheck2, LuLogOut, LuMenu, LuMoon, LuSun, LuX } from 'react-icons/lu';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './DashboardLayout.css';

export default function DashboardLayout({ roleLabel, navItems, activeKey, onSelectNav, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="dash-shell">
      <aside className={`dash-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="dash-sidebar-top">
          <div className="dash-brand-row">
            <Link to="/" className="dash-brand">
              <span className="brand-mark" aria-hidden="true">
                <LuFileCheck2 size={17} />
              </span>
              <span>DocVerify</span>
            </Link>
            <button
              type="button"
              className="icon-btn dash-mobile-menu-btn"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <LuX size={16} />
            </button>
          </div>

          <div>
            <p className="dash-nav-group-label">{roleLabel} Workspace</p>
            <nav className="dash-nav" aria-label={`${roleLabel} navigation`}>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`dash-nav-item ${activeKey === item.key ? 'active' : ''}`}
                    onClick={() => {
                      onSelectNav?.(item.key);
                      setMenuOpen(false);
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="dash-sidebar-foot">
          <div className="dash-user-card" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            {user?.avatarUrl && (
              <img
                src={user.avatarUrl}
                alt=""
                style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
            <div style={{ minWidth: 0 }}>
              <div className="dash-user-name">{user?.name}</div>
              <div className="dash-user-email">{user?.email}</div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary" onClick={handleLogout}>
            <LuLogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="dash-main-col">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="icon-btn dash-mobile-menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <LuMenu size={16} />
            </button>
            <span className="dash-role-pill">Role: {user?.role}</span>
          </div>

          <div className="dash-topbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            >
              {theme === 'light' ? <LuMoon size={16} /> : <LuSun size={16} />}
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              <LuLogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="dash-content">{children}</main>
      </div>
    </div>
  );
}

