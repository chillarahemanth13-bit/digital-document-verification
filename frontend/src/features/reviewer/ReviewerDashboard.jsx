import { useCallback, useEffect, useState } from 'react';
import {
  LuArrowRight,
  LuCircleAlert,
  LuCircleCheck,
  LuClock,
  LuFileSearch,
  LuFileText,
  LuLayoutDashboard,
  LuMessageSquare,
  LuScanText,
  LuSend,
  LuSquareCheck,
  LuUser,
} from 'react-icons/lu';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import DashboardLayout from '../../components/DashboardLayout';
import ProfilePanel from '../profile/ProfilePanel';
import { dashboardApi } from '../../services/api';
import ReviewerQueuePanel from './ReviewerQueuePanel';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LuLayoutDashboard },
  { key: 'queue', label: 'Verification Queue', icon: LuFileSearch },
  { key: 'ocr', label: 'OCR & Hash Checks', icon: LuSquareCheck },
  { key: 'corrections', label: 'Correction Requests', icon: LuCircleAlert },
  { key: 'comments', label: 'Comments & Feedback', icon: LuMessageSquare },
  { key: 'profile', label: 'Profile', icon: LuUser },
];

const STATUS_PIE_ITEMS = [
  { key: 'submitted', name: 'Submitted', color: '#1d4ed8' },
  { key: 'underReview', name: 'Under Review', color: '#0284c7' },
  { key: 'correctionRequired', name: 'Correction Required', color: '#b45309' },
  { key: 'approved', name: 'Approved', color: '#15803d' },
  { key: 'rejected', name: 'Rejected', color: '#b91c1c' },
];

export default function ReviewerDashboard() {
  const [activeKey, setActiveKey] = useState('overview');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const loadOverview = useCallback(() => {
    dashboardApi
      .getReviewer()
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const stats = data?.stats;
  const recentQueue = (data?.recentQueue || []).slice(0, 4);
  const statusPieData = stats
    ? STATUS_PIE_ITEMS.map((item) => ({
        name: item.name,
        value: stats[item.key] || 0,
        color: item.color,
      })).filter((item) => item.value > 0)
    : [];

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

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {activeKey === 'profile' ? (
        <ProfilePanel />
      ) : activeKey === 'overview' ? (
        <>
          {/* Row 1: 4 Stat Cards matching UserDashboard */}
          <div className="dash-stat-grid">
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Submitted</span>
                <LuSend size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.submitted : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Under Review</span>
                <LuClock size={15} style={{ color: 'var(--primary)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.underReview : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Correction Required</span>
                <LuCircleAlert size={15} style={{ color: 'var(--warning)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.correctionRequired : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div
                className="dash-stat-label"
                style={{ display: 'flex', justifyContent: 'space-between' }}
              >
                <span>Verified by Me</span>
                <LuCircleCheck size={15} style={{ color: 'var(--success)' }} />
              </div>
              <div className="dash-stat-val">{stats ? stats.verifiedByMe : '—'}</div>
            </div>
          </div>

          {/* Pending queue action banner when documents need inspection */}
          {stats && stats.submitted > 0 && (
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
                <LuFileSearch size={17} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <span>
                  You have <strong>{stats.submitted}</strong> newly submitted document(s) waiting
                  for verification.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                onClick={() => setActiveKey('queue')}
              >
                <span>Inspect Queue</span>
                <LuArrowRight size={14} />
              </button>
            </div>
          )}

          {/* Row 2: Equal-Height 2-Column Split (Recent Queue + Status Pie Chart) */}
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
                  <h2 style={{ margin: 0, fontSize: '1rem' }}>Recent Verification Queue</h2>
                  <p
                    style={{
                      margin: '0.2rem 0 0',
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Latest documents awaiting review or OCR checks.
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                    onClick={() => setActiveKey('ocr')}
                  >
                    <LuScanText size={14} />
                    <span>OCR Checks</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
                    onClick={() => setActiveKey('queue')}
                  >
                    <span>Open Queue</span>
                    <LuArrowRight size={14} />
                  </button>
                </div>
              </div>

              {recentQueue.length === 0 ? (
                <div className="doc-empty-state" style={{ flex: 1, justifyContent: 'center' }}>
                  <LuFileText size={26} style={{ opacity: 0.45 }} />
                  <strong style={{ color: 'var(--text-primary)' }}>Queue is empty</strong>
                  <span>New applicant submissions will appear here automatically.</span>
                </div>
              ) : (
                <div className="doc-list">
                  {recentQueue.map((doc) => (
                    <div className="doc-list-item" key={doc._id}>
                      <div className="doc-list-top">
                        <div>
                          <div className="doc-list-title">{doc.title}</div>
                          <div className="doc-list-meta">
                            {doc.documentId} • {doc.owner?.name || 'Applicant'} • {doc.category} •{' '}
                            {doc.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.32rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => setActiveKey('queue')}
                        >
                          <LuFileSearch size={14} />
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
                <h2 style={{ margin: 0, fontSize: '1rem' }}>Verification Status Breakdown</h2>
                <p
                  style={{
                    margin: '0.2rem 0 0',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Distribution across all documents in the pipeline.
                </p>
              </div>

              {statusPieData.length === 0 ? (
                <div className="doc-empty-state" style={{ flex: 1, justifyContent: 'center' }}>
                  <LuFileText size={26} style={{ opacity: 0.45 }} />
                  <strong style={{ color: 'var(--text-primary)' }}>No data to chart yet</strong>
                  <span>Status distribution appears once documents are submitted.</span>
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
        <ReviewerQueuePanel mode={activeKey} onActionSuccess={loadOverview} />
      )}
    </DashboardLayout>
  );
}
