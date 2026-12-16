import { useEffect, useState } from 'react';
import { LuCircleAlert, LuSquareCheck, LuFileSearch, LuLayoutDashboard, LuMessageSquare, LuUser } from 'react-icons/lu';
import DashboardLayout from '../../components/DashboardLayout';
import ProfilePanel from '../profile/ProfilePanel';
import { dashboardApi } from '../../services/api';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LuLayoutDashboard },
  { key: 'queue', label: 'Verification Queue', icon: LuFileSearch },
  { key: 'ocr', label: 'OCR & Hash Checks', icon: LuSquareCheck },
  { key: 'corrections', label: 'Correction Requests', icon: LuCircleAlert },
  { key: 'comments', label: 'Comments & Feedback', icon: LuMessageSquare },
  { key: 'profile', label: 'Profile', icon: LuUser },
];

export default function ReviewerDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.getReviewer().then(setData).catch((err) => setError(err.message));
  }, []);

  const currentTab = NAV_ITEMS.find((item) => item.key === activeKey);

  return (
    <DashboardLayout
      roleLabel="Reviewer"
      navItems={NAV_ITEMS}
      activeKey={activeKey}
      onSelectNav={setActiveKey}
    >
      <div className="dash-header">
        <p className="eyebrow-mono">REVIEWER WORKSPACE</p>
        <h1 className="dash-title">{data?.title || 'Reviewer Dashboard'}</h1>
        <p className="dash-subtitle">
          Inspect document scans, validate OCR-extracted fields, and request corrections when needed.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      {activeKey === 'profile' ? (
        <ProfilePanel />
      ) : (
        <section className="dash-module-card">
          <div className="dash-module-head">
            <h2 className="dash-module-title">{currentTab?.label}</h2>
            <span className="dash-module-tag">Reviewer</span>
          </div>
          <p className="dash-module-desc">
            {activeKey === 'overview'
              ? 'Reviewer workspace overview.'
              : `${currentTab?.label} will be implemented in the upcoming module.`}
          </p>
        </section>
      )}
    </DashboardLayout>
  );
}
