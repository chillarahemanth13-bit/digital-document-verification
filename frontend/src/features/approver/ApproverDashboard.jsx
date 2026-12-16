import { useEffect, useState } from 'react';
import { FileCheck, KeyRound, LayoutDashboard, QrCode, UserCheck, User as UserIcon } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { dashboardApi } from '../../services/api';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'pending', label: 'Ready for Sign-Off', icon: UserCheck },
  { key: 'signatures', label: 'Digital Signatures', icon: KeyRound },
  { key: 'qr', label: 'Approved QR Records', icon: QrCode },
  { key: 'decisions', label: 'Approval Log', icon: FileCheck },
  { key: 'profile', label: 'Profile', icon: UserIcon },
];

export default function ApproverDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.getApprover().then(setData).catch((err) => setError(err.message));
  }, []);

  const currentTab = NAV_ITEMS.find((item) => item.key === activeKey);

  return (
    <DashboardLayout
      roleLabel="Approver"
      navItems={NAV_ITEMS}
      activeKey={activeKey}
      onSelectNav={setActiveKey}
    >
      <div className="dash-header">
        <p className="eyebrow-mono">APPROVER WORKSPACE</p>
        <h1 className="dash-title">{data?.title || 'Approver Dashboard'}</h1>
        <p className="dash-subtitle">
          Execute final document sign-off, apply digital signatures, and issue QR verification records.
        </p>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <section className="dash-module-card">
        <div className="dash-module-head">
          <h2 className="dash-module-title">{currentTab?.label}</h2>
          <span className="dash-module-tag">Approver</span>
        </div>
        <p className="dash-module-desc">
          {activeKey === 'overview'
            ? 'Approver workspace overview.'
            : `${currentTab?.label} will be implemented in the upcoming module.`}
        </p>
      </section>
    </DashboardLayout>
  );
}
