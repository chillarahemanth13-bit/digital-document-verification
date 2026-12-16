import { useEffect, useState } from 'react';
import { BarChart3, FolderKanban, GitBranch, LayoutDashboard, ScrollText, Users } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { dashboardApi } from '../../services/api';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'users', label: 'Users & Roles', icon: Users },
  { key: 'categories', label: 'Document Categories', icon: FolderKanban },
  { key: 'workflows', label: 'Approval Workflows', icon: GitBranch },
  { key: 'audit', label: 'Audit Logs', icon: ScrollText },
  { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
];

export default function AdminDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.getAdmin().then(setData).catch((err) => setError(err.message));
  }, []);

  const currentTab = NAV_ITEMS.find((item) => item.key === activeKey);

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

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <section className="dash-module-card">
        <div className="dash-module-head">
          <h2 className="dash-module-title">{currentTab?.label}</h2>
          <span className="dash-module-tag">Admin</span>
        </div>
        <p className="dash-module-desc">
          {activeKey === 'overview'
            ? 'Administrator workspace overview.'
            : `${currentTab?.label} will be implemented in the upcoming module.`}
        </p>
      </section>
    </DashboardLayout>
  );
}
