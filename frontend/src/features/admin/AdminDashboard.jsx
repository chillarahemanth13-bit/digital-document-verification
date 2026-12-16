import { useEffect, useState } from 'react';
import { LuChartBar, LuFolderKanban, LuGitBranch, LuLayoutDashboard, LuScrollText, LuUser, LuUsers } from 'react-icons/lu';
import DashboardLayout from '../../components/DashboardLayout';
import ProfilePanel from '../profile/ProfilePanel';
import CategoryManagerPanel from './CategoryManagerPanel';
import { dashboardApi } from '../../services/api';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LuLayoutDashboard },
  { key: 'users', label: 'Users & Roles', icon: LuUsers },
  { key: 'categories', label: 'Document Categories', icon: LuFolderKanban },
  { key: 'workflows', label: 'Approval Workflows', icon: LuGitBranch },
  { key: 'audit', label: 'Audit Logs', icon: LuScrollText },
  { key: 'reports', label: 'Reports & Analytics', icon: LuChartBar },
  { key: 'profile', label: 'Profile', icon: LuUser },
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

      {activeKey === 'profile' ? (
        <ProfilePanel />
      ) : activeKey === 'categories' ? (
        <CategoryManagerPanel />
      ) : (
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
      )}
    </DashboardLayout>
  );
}
