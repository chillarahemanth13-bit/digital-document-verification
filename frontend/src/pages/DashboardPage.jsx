import { Shield, Upload, FileSearch, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_SUMMARY = {
  user: {
    title: 'Applicant Workspace',
    icon: Upload,
    desc: 'Upload documents for verification, monitor status updates, and re-upload corrections.',
  },
  reviewer: {
    title: 'Reviewer Workspace',
    icon: FileSearch,
    desc: 'Inspect submitted documents, verify OCR-extracted fields, and request corrections.',
  },
  approver: {
    title: 'Approver Workspace',
    icon: UserCheck,
    desc: 'Perform final sign-off, apply digital signatures, and issue QR verification records.',
  },
  admin: {
    title: 'Administrator Workspace',
    icon: Shield,
    desc: 'Manage users, roles, document categories, approval workflows, and audit logs.',
  },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const info = ROLE_SUMMARY[user?.role] || ROLE_SUMMARY.user;
  const Icon = info.icon;

  return (
    <main className="container" style={{ paddingBlock: '3rem' }}>
      <div className="surface-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--primary-soft)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={20} />
          </span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{info.title}</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Signed in as <strong>{user?.name}</strong> ({user?.email}) • Role:{' '}
              <span className="mono" style={{ color: 'var(--primary)' }}>
                {user?.role}
              </span>
            </p>
          </div>
        </div>

        <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 640 }}>{info.desc}</p>
      </div>
    </main>
  );
}
