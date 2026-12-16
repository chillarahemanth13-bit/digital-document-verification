import { useEffect, useState } from 'react';
import { FileText, History, LayoutDashboard, RefreshCw, Upload, User as UserIcon } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { dashboardApi } from '../../services/api';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'submit', label: 'Submit Document', icon: Upload },
  { key: 'submissions', label: 'My Submissions', icon: FileText },
  { key: 'corrections', label: 'Correction Requests', icon: RefreshCw },
  { key: 'history', label: 'Document History', icon: History },
  { key: 'profile', label: 'Profile', icon: UserIcon },
];

export default function UserDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.getUser().then(setData).catch((err) => setError(err.message));
  }, []);

  const currentTab = NAV_ITEMS.find((item) => item.key === activeKey);

  return (
    <DashboardLayout
      roleLabel="Applicant"
      navItems={NAV_ITEMS}
      activeKey={activeKey}
      onSelectNav={setActiveKey}
    >
      <div className="dash-header">
        <p className="eyebrow-mono">APPLICANT WORKSPACE</p>
        <h1 className="dash-title">{data?.title || 'Applicant Dashboard'}</h1>
        <p className="dash-subtitle">
          Submit documents, monitor verification progress, and respond to correction requests.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <section className="dash-module-card">
        <div className="dash-module-head">
          <h2 className="dash-module-title">{currentTab?.label}</h2>
          <span className="dash-module-tag">Applicant</span>
        </div>
        <p className="dash-module-desc">
          {activeKey === 'overview'
            ? 'Applicant workspace overview.'
            : `${currentTab?.label} will be implemented in the upcoming module.`}
        </p>
      </section>
    </DashboardLayout>
  );
}
