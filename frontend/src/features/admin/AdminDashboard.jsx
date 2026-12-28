import { useCallback, useEffect, useState } from 'react';
import {
  LuArrowRight,
  LuChartBar,
  LuCircleCheck,
  LuFileText,
  LuFolderKanban,
  LuGitBranch,
  LuLayoutDashboard,
  LuScrollText,
  LuUser,
  LuUsers,
} from 'react-icons/lu';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardLayout from '../../components/DashboardLayout';
import ProfilePanel from '../profile/ProfilePanel';
import { dashboardApi } from '../../services/api';
import AdminAuditPanel from './AdminAuditPanel';
import AdminReportsPanel from './AdminReportsPanel';
import AdminUsersPanel from './AdminUsersPanel';
import AdminWorkflowsPanel from './AdminWorkflowsPanel';
import CategoryManagerPanel from './CategoryManagerPanel';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LuLayoutDashboard },
  { key: 'users', label: 'Users & Roles', icon: LuUsers },
  { key: 'categories', label: 'Document Categories', icon: LuFolderKanban },
  { key: 'workflows', label: 'Approval Workflows', icon: LuGitBranch },
  { key: 'audit', label: 'Audit Logs', icon: LuScrollText },
  { key: 'reports', label: 'Reports & Analytics', icon: LuChartBar },
  { key: 'profile', label: 'Profile', icon: LuUser },
];

const DOC_PIE_ITEMS = [
  { key: 'Submitted', color: '#1d4ed8' },
  { key: 'Under Review', color: '#0284c7' },
  { key: 'Correction Required', color: '#b45309' },
  { key: 'Approved', color: '#15803d' },
  { key: 'Rejected', color: '#b91c1c' },
];

export default function AdminDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const loadOverview = useCallback(() => {
    dashboardApi
      .getAdmin()
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const stats = data?.stats;
  const docStatusCounts = stats?.docStatusCounts || {};
  const roleCounts = stats?.roleCounts || {};

  const docPieData = DOC_PIE_ITEMS.map((item) => ({
    name: item.key,
    value: docStatusCounts[item.key] || 0,
    color: item.color,
  })).filter((d) => d.value > 0);

  const roleBarData = [
    { name: 'Applicants', count: roleCounts.user || 0 },
    { name: 'Reviewers', count: roleCounts.reviewer || 0 },
    { name: 'Approvers', count: roleCounts.approver || 0 },
    { name: 'Admins', count: roleCounts.admin || 0 },
  ];

  return (
    <DashboardLayout
      roleLabel="Admin"
      navItems={NAV_ITEMS}
      activeKey={activeKey}
      onSelectNav={setActiveKey}
    >
      <div className="dash-header">
        <p className="eyebrow-mono">ADMINISTRATOR WORKSPACE</p>
        <h1 className="dash-title">{data?.title || 'Administrator Dashboard'}</h1>
        <p className="dash-subtitle">
          Manage users, reviewers, document categories, approval workflows, and system settings.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {activeKey === 'profile' ? (
        <ProfilePanel />
      ) : activeKey === 'users' ? (
        <AdminUsersPanel onUserUpdated={loadOverview} />
      ) : activeKey === 'categories' ? (
        <CategoryManagerPanel />
      ) : activeKey === 'workflows' ? (
        <AdminWorkflowsPanel />
      ) : activeKey === 'audit' ? (
        <AdminAuditPanel />
      ) : activeKey === 'reports' ? (
        <AdminReportsPanel />
      ) : (
        <>
          <div className="dash-stat-grid">
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Total Users</span>
                <LuUsers size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.totalUsers : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Total Documents</span>
                <LuFileText size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.totalDocuments : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Approved Documents</span>
                <LuCircleCheck size={15} style={{ color: 'var(--success)' }} />
              </div>
              <div className="dash-stat-val">{stats ? docStatusCounts.Approved || 0 : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Audit Events</span>
                <LuScrollText size={15} style={{ color: 'var(--warning)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.totalAuditLogs : '—'}</div>
            </div>
          </div>

          <div className="dash-overview-split">
            <section className="surface-card" style={{ padding: '1.5rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: '1rem' }}>Document Status Breakdown</h2>
                  <p
                    style={{
                      margin: '0.2rem 0 0',
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Live verification distribution across the platform.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                  onClick={() => setActiveKey('reports')}
                >
                  <span>Full Reports</span>
                  <LuArrowRight size={13} />
                </button>
              </div>

              {docPieData.length === 0 ? (
                <div className="doc-empty-state">
                  <LuFileText size={24} style={{ opacity: 0.45 }} />
                  <span>No document submissions yet.</span>
                </div>
              ) : (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={docPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {docPieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="surface-card" style={{ padding: '1.5rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1rem',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: '1rem' }}>Users by Role</h2>
                  <p
                    style={{
                      margin: '0.2rem 0 0',
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Active role distribution across the workspace.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                  onClick={() => setActiveKey('users')}
                >
                  <span>Manage Users</span>
                  <LuArrowRight size={13} />
                </button>
              </div>

              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roleBarData} margin={{ top: 10, right: 16, left: -12, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Accounts" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
