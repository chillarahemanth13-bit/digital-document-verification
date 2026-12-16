import { useEffect, useState } from 'react';
import {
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

  const currentTab = NAV_ITEMS.find((item) => item.key === activeKey);
  const stats = data?.stats;
  const recent = data?.recentDocuments || [];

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
      ) : activeKey === 'overview' ? (
        <>
          <div className="dash-stat-grid">
            <div className="dash-stat-card">
              <div className="dash-stat-label">Total Submissions</div>
              <div className="dash-stat-val">{stats ? stats.total : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-label">Submitted / Under Review</div>
              <div className="dash-stat-val">
                {stats ? stats.submitted + stats.underReview : '—'}
              </div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-label">Correction Required</div>
              <div className="dash-stat-val">{stats ? stats.correctionRequired : '—'}</div>
            </div>
            <div className="dash-stat-card">
              <div className="dash-stat-label">Approved</div>
              <div className="dash-stat-val">{stats ? stats.approved : '—'}</div>
            </div>
          </div>

          <section className="surface-card" style={{ padding: '1.5rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                marginBottom: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1rem' }}>Recent Submissions</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Latest documents you submitted for verification.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setActiveKey('submit')}
              >
                <LuUpload size={15} />
                <span>Submit Document</span>
              </button>
            </div>

            {recent.length === 0 ? (
              <div className="doc-empty-state">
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

          <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
        </>
      ) : (
        <section className="dash-module-card">
          <div className="dash-module-head">
            <h2 className="dash-module-title">{currentTab?.label}</h2>
            <span className="dash-module-tag">Applicant</span>
          </div>
          <p className="dash-module-desc">
            {`${currentTab?.label} will be implemented in the upcoming module.`}
          </p>
        </section>
      )}
    </DashboardLayout>
  );
}
