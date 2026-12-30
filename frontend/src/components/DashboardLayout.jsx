import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LuBell,
  LuCheckCheck,
  LuFileCheck2,
  LuLogOut,
  LuMenu,
  LuMoon,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuSun,
  LuX,
} from 'react-icons/lu';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { notificationsApi } from '../services/api';
import './DashboardLayout.css';

export default function DashboardLayout({ roleLabel, navItems, activeKey, onSelectNav, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('docverify_sidebar_collapsed') === 'true'
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    notificationsApi
      .list()
      .then((res) => {
        if (active) {
          setNotifications(res.notifications || []);
          setUnreadCount(res.unreadCount || 0);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleMarkRead(id) {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationsApi.markAllRead();
      setNotifications([]);
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('docverify_sidebar_collapsed', String(next));
      return next;
    });
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className={`dash-shell ${collapsed ? 'collapsed' : ''}`}>
      {menuOpen && (
        <div
          className="dash-mobile-backdrop"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside className={`dash-sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="dash-sidebar-top">
          <div className="dash-brand-row">
            <button
              type="button"
              className="dash-brand"
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
              onClick={() => {
                onSelectNav?.('overview');
                setMenuOpen(false);
              }}
              title="Dashboard Overview"
            >
              <span className="brand-mark" aria-hidden="true">
                <LuFileCheck2 size={17} />
              </span>
              <span className="dash-brand-text">DocVerify</span>
            </button>
            <button
              type="button"
              className="dash-collapse-btn"
              onClick={toggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <LuPanelLeftOpen size={17} /> : <LuPanelLeftClose size={17} />}
            </button>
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
                    title={collapsed ? item.label : undefined}
                    onClick={() => {
                      onSelectNav?.(item.key);
                      setMenuOpen(false);
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span className="dash-nav-label">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="dash-sidebar-foot">
          <div
            className="dash-user-card"
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}
            title={collapsed ? `${user?.name} (${user?.email})` : undefined}
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-soft)',
                  color: 'var(--primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  flexShrink: 0,
                }}
              >
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </span>
            )}
            <div className="dash-user-meta" style={{ minWidth: 0 }}>
              <div className="dash-user-name">{user?.name}</div>
              <div className="dash-user-email">{user?.email}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
          >
            <LuLogOut size={15} />
            <span className="dash-logout-text">Logout</span>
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

          <div className="dash-topbar-actions" style={{ position: 'relative' }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              style={{ position: 'relative' }}
            >
              <LuBell size={16} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    minWidth: 17,
                    height: 17,
                    padding: '0 4px',
                    borderRadius: 999,
                    background: '#ef4444',
                    color: '#fff',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                className="surface-card"
                style={{
                  position: 'absolute',
                  top: '115%',
                  right: 0,
                  width: 'min(340px, 88vw)',
                  maxHeight: 380,
                  overflowY: 'auto',
                  zIndex: 70,
                  padding: '0.85rem',
                  boxShadow: 'var(--shadow-md)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.65rem',
                    paddingBottom: '0.5rem',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <strong style={{ fontSize: '0.88rem' }}>Notifications</strong>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.2rem 0.55rem', fontSize: '0.74rem' }}
                      onClick={handleMarkAllRead}
                    >
                      <LuCheckCheck size={13} />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p style={{ margin: '0.5rem 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    No notifications yet.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => !n.isRead && handleMarkRead(n._id)}
                        style={{
                          padding: '0.6rem 0.7rem',
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          background: n.isRead ? 'var(--surface)' : 'var(--primary-soft)',
                          cursor: n.isRead ? 'default' : 'pointer',
                          fontSize: '0.8rem',
                        }}
                      >
                        <div style={{ fontWeight: 600, marginBottom: 2 }}>{n.title}</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>
                          {n.message}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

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
