import { useEffect, useState } from 'react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  LuArrowRight,
  LuCircleAlert,
  LuCircleCheck,
  LuClock,
  LuEye,
  LuFileText,
  LuHistory,
  LuLayoutDashboard,
  LuRefreshCw,
  LuUpload,
  LuUser,
} from 'react-icons/lu';
import DashboardLayout from '../../components/DashboardLayout';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';
import { dashboardApi } from '../../services/api';
import ProfilePanel from '../profile/ProfilePanel';
import CorrectionRequestsPanel from './CorrectionRequestsPanel';
import DocumentHistoryPanel from './DocumentHistoryPanel';
import DocumentUploadPanel from './DocumentUploadPanel';
import MySubmissionsPanel from './MySubmissionsPanel';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LuLayoutDashboard },
  { key: 'submit', label: 'Submit Document', icon: LuUpload },
  { key: 'submissions', label: 'My Submissions', icon: LuFileText },
  { key: 'corrections', label: 'Correction Requests', icon: LuRefreshCw },
  { key: 'history', label: 'Document History', icon: LuHistory },
  { key: 'profile', label: 'Profile', icon: LuUser },
];

const STATUS_PIE_ITEMS = [
  { key: 'submitted', name: 'Submitted', color: '#1d4ed8' },
  { key: 'underReview', name: 'Under Review', color: '#0284c7' },
  { key: 'correctionRequired', name: 'Correction Required', color: '#b45309' },
  { key: 'approved', name: 'Approved', color: '#15803d' },
  { key: 'rejected', name: 'Rejected', color: '#b91c1c' },
];

export default function UserDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    if (activeKey !== 'overview') return;
    let active = true;
    dashboardApi
      .getUser()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [activeKey]);

  const stats = data?.stats;
  const recent = (data?.recentDocuments || []).slice(0, 4);
  const statusPieData = stats
    ? STATUS_PIE_ITEMS.map((item) => ({
        name: item.name,
        value: stats[item.key] || 0,
        color: item.color,
      })).filter((item) => item.value > 0)
    : [];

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

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {activeKey === 'profile' ? (
        <ProfilePanel />
      ) : activeKey === 'submit' ? (
        <DocumentUploadPanel />
      ) : activeKey === 'submissions' ? (
        <MySubmissionsPanel />
      ) : activeKey === 'corrections' ? (
        <CorrectionRequestsPanel />
      ) : activeKey === 'history' ? (
        <DocumentHistoryPanel />
      ) : (
        <>
          {/* Row 1: 4 Stat Cards */}
          <div className="dash-stat-grid">
            <div className="dash-stat-card">
              <div className="dash-stat-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total Submissions</span>
                <LuFileText size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.total : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Submitted / In Review</span>
                <LuClock size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">
                {stats ? stats.submitted + stats.underReview : '—'}
              </div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Correction Required</span>
                <LuCircleAlert size={15} style={{ color: 'var(--warning)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.correctionRequired : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Approved</span>
                <LuCircleCheck size={15} style={{ color: 'var(--success)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.approved : '—'}</div>
            </div>
          </div>

          {/* Optional Action Banner only when corrections are pending */}
          {stats && stats.correctionRequired > 0 && (
            <div
              className="surface-card"
              style={{
                padding: '0.9rem 1.25rem',
                marginBottom: '1.25rem',
                backgroundColor: 'var(--warning-soft)',
                borderColor: 'var(--warning-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem' }}>
                <LuCircleAlert size={17} style={{ color: 'var(--warning)', flexShrink: 0 }} />
                <span>
                  You have <strong>{stats.correctionRequired}</strong> document(s) requiring
                  corrections.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                onClick={() => setActiveKey('corrections')}
              >
                <span>Review &amp; Re-upload</span>
                <LuArrowRight size={14} />
              </button>
            </div>
          )}

          {/* Row 2: Equal-Height 2-Column Split (Recent Submissions + Category Pie Chart) */}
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
                  <h2 style={{ margin: 0, fontSize: '1rem' }}>Recent Submissions</h2>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Latest documents submitted for verification.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {recent.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                      onClick={() => setActiveKey('submissions')}
                    >
                      <span>View all</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                    onClick={() => setActiveKey('submit')}
                  >
                    <LuUpload size={14} />
                    <span>Submit Document</span>
                  </button>
                </div>
              </div>

              {recent.length === 0 ? (
                <div className="doc-empty-state" style={{ flex: 1, justifyContent: 'center' }}>
                  <LuFileText size={26} style={{ opacity: 0.45 }} />
                  <strong style={{ color: 'var(--text-primary)' }}>No submissions yet</strong>
                  <span>Click &ldquo;Submit Document&rdquo; to upload your first file.</span>
                </div>
              ) : (
                <div className="doc-list">
                  {recent.map((doc) => (
                    <div className="doc-list-item" key={doc._id}>
                      <div className="doc-list-top">
                        <div>
                          <div className="doc-list-title">{doc.title}</div>
                          <div className="doc-list-meta">
                            {doc.documentId} • {doc.category} • {doc.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.32rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => setPreviewDoc(doc)}
                        >
                          <LuEye size={14} />
                          <span>Preview</span>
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
              <div style={{ marginBottom: '0.75rem' }}>
                <h2 style={{ margin: 0, fontSize: '1rem' }}>Submissions by Status</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Breakdown of Submitted, Under Review, Correction, Approved, and Rejected.
                </p>
              </div>

              {statusPieData.length === 0 ? (
                <div className="doc-empty-state" style={{ flex: 1, justifyContent: 'center' }}>
                  <span>Upload documents to see status breakdown.</span>
                </div>
              ) : (
                <div style={{ width: '100%', height: 270 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="44%"
                        innerRadius={54}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {statusPieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend
                        verticalAlign="bottom"
                        iconType="circle"
                        wrapperStyle={{ fontSize: '0.78rem', paddingTop: '8px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
        </>
      )}
    </DashboardLayout>
  );
}
