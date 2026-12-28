import { useCallback, useEffect, useState } from 'react';
import {
  LuArrowRight,
  LuCircleCheck,
  LuFileCheck,
  LuFileText,
  LuKeyRound,
  LuLayoutDashboard,
  LuQrCode,
  LuUser,
  LuUserCheck,
} from 'react-icons/lu';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import DashboardLayout from '../../components/DashboardLayout';
import ProfilePanel from '../profile/ProfilePanel';
import { dashboardApi } from '../../services/api';
import ApproverQueuePanel from './ApproverQueuePanel';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LuLayoutDashboard },
  { key: 'pending', label: 'Ready for Sign-Off', icon: LuUserCheck },
  { key: 'signatures', label: 'Digital Signatures', icon: LuKeyRound },
  { key: 'qr', label: 'Approved QR Records', icon: LuQrCode },
  { key: 'decisions', label: 'Approval Log', icon: LuFileCheck },
  { key: 'profile', label: 'Profile', icon: LuUser },
];

const PIPELINE_PIE_ITEMS = [
  { key: 'submitted', name: 'Submitted', color: '#1d4ed8' },
  { key: 'underReview', name: 'Ready / Under Review', color: '#0284c7' },
  { key: 'correctionRequired', name: 'Correction Required', color: '#b45309' },
  { key: 'approved', name: 'Approved & Signed', color: '#15803d' },
  { key: 'rejected', name: 'Rejected', color: '#b91c1c' },
];

export default function ApproverDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const loadOverview = useCallback(() => {
    dashboardApi
      .getApprover()
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const stats = data?.stats;
  const recentQueue = (data?.recentQueue || []).slice(0, 4);
  const statusPieData = stats
    ? PIPELINE_PIE_ITEMS.map((item) => ({
        name: item.name,
        value: stats[item.key] || 0,
        color: item.color,
      })).filter((item) => item.value > 0)
    : [];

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

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {activeKey === 'profile' ? (
        <ProfilePanel />
      ) : activeKey === 'overview' ? (
        <>
          <div className="dash-stat-grid">
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Ready for Sign-Off</span>
                <LuUserCheck size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.underReview : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Signed by Me</span>
                <LuKeyRound size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.approvedByMe : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>QR Codes Issued</span>
                <LuQrCode size={15} style={{ color: 'var(--success)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.qrIssued : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Total Approved</span>
                <LuCircleCheck size={15} style={{ color: 'var(--success)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.approved : '—'}</div>
            </div>
          </div>

          {stats && stats.underReview > 0 && (
            <div
              className="surface-card"
              style={{
                padding: '0.9rem 1.25rem',
                marginBottom: '1.25rem',
                backgroundColor: 'var(--primary-soft)',
                borderColor: 'rgba(59, 130, 246, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem' }}>
                <LuUserCheck size={17} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <span>
                  You have <strong>{stats.underReview}</strong> verified document(s) ready for final
                  sign-off and digital signature.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                onClick={() => setActiveKey('pending')}
              >
                <span>Open Sign-Off Queue</span>
                <LuArrowRight size={14} />
              </button>
            </div>
          )}

          <div className="dash-overview-split">
            <section
              className="surface-card"
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  marginBottom: '1.1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: '1rem' }}>Recent Sign-Off Queue</h2>
                  <p
                    style={{
                      margin: '0.2rem 0 0',
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Latest verified documents awaiting final approval or recently signed.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                    onClick={() => setActiveKey('qr')}
                  >
                    <LuQrCode size={14} />
                    <span>QR Records</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                    onClick={() => setActiveKey('pending')}
                  >
                    <span>Sign-Off Queue</span>
                    <LuArrowRight size={14} />
                  </button>
                </div>
              </div>

              {recentQueue.length === 0 ? (
                <div className="doc-empty-state" style={{ flex: 1, justifyContent: 'center' }}>
                  <LuFileText size={26} style={{ opacity: 0.45 }} />
                  <strong style={{ color: 'var(--text-primary)' }}>No documents ready yet</strong>
                  <span>Documents verified by reviewers will appear here for sign-off.</span>
                </div>
              ) : (
                <div className="doc-list">
                  {recentQueue.map((doc) => (
                    <div className="doc-list-item" key={doc._id}>
                      <div className="doc-list-top">
                        <div>
                          <div className="doc-list-title">{doc.title}</div>
                          <div className="doc-list-meta">
                            {doc.documentId} • {doc.owner?.name || 'Applicant'} • {doc.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.32rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => setActiveKey('pending')}
                        >
                          <LuUserCheck size={14} />
                          <span>Review</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section
              className="surface-card"
              style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, fontSize: '1rem' }}>Approval Pipeline Breakdown</h2>
                <p
                  style={{
                    margin: '0.2rem 0 0',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Distribution of all documents across verification and sign-off stages.
                </p>
              </div>

              {statusPieData.length === 0 ? (
                <div className="doc-empty-state" style={{ flex: 1, justifyContent: 'center' }}>
                  <LuFileText size={26} style={{ opacity: 0.45 }} />
                  <strong style={{ color: 'var(--text-primary)' }}>No data to chart yet</strong>
                  <span>Pipeline distribution appears once documents are submitted.</span>
                </div>
              ) : (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {statusPieData.map((entry) => (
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
          </div>
        </>
      ) : (
        <ApproverQueuePanel mode={activeKey} onActionSuccess={loadOverview} />
      )}
    </DashboardLayout>
  );
}
