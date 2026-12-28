import { useEffect, useState } from 'react';
import { LuClock, LuDownload, LuExternalLink, LuFileText, LuHistory } from 'react-icons/lu';
import { documentsApi } from '../../services/api';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentHistoryPanel() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    documentsApi
      .getHistory()
      .then((res) => {
        if (active) setDocuments(res.documents || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load document history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="surface-card" style={{ padding: '1.5rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          paddingBottom: '1rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 0.2rem', fontSize: '1.02rem' }}>Document History</h2>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Track previous file versions, submission dates, and verification records.
          </p>
        </div>
        <span className="doc-format-chip">{documents.length} records</span>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Loading document history...
        </p>
      ) : documents.length === 0 ? (
        <div className="doc-empty-state">
          <LuHistory size={28} style={{ opacity: 0.45 }} />
          <strong style={{ color: 'var(--text-primary)' }}>No history yet</strong>
          <span>Your submission timelines and version records will appear here.</span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {documents.map((doc) => (
            <article
              key={doc._id}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--bg)',
                padding: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.9rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span className="doc-list-icon">
                    <LuFileText size={16} />
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{doc.title}</div>
                    <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {doc.documentId} • {doc.category} • Current: v{doc.currentVersion || 1}
                    </div>
                  </div>
                </div>

                <span className="doc-status-badge">{doc.status}</span>
              </div>

              {/* Timeline */}
              {doc.history?.length > 0 && (
                <div>
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '0.45rem',
                    }}
                  >
                    ACTIVITY TIMELINE
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {doc.history.map((ev, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem',
                          fontSize: '0.82rem',
                          padding: '0.45rem 0.65rem',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--surface)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <LuClock size={13} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                          <span>
                            <strong>{ev.action}</strong> ({ev.status}) — {ev.actorName}{' '}
                            <span style={{ color: 'var(--text-muted)' }}>({ev.actorRole})</span>
                            {ev.note ? `: ${ev.note}` : ''}
                          </span>
                        </div>
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                          {new Date(ev.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Previous Versions */}
              {doc.versions?.length > 0 && (
                <div>
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: '0.45rem',
                    }}
                  >
                    PREVIOUS VERSIONS ({doc.versions.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {doc.versions.map((v) => (
                      <div
                        key={v.versionNumber}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem',
                          fontSize: '0.8rem',
                          padding: '0.45rem 0.65rem',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--surface)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div>
                          <span className="mono" style={{ fontWeight: 600 }}>
                            v{v.versionNumber}
                          </span>{' '}
                          • {v.originalName} ({formatBytes(v.fileSize)})
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <a
                            href={v.filePath}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost"
                            style={{ padding: '0.2rem 0.45rem', fontSize: '0.75rem' }}
                          >
                            <LuExternalLink size={13} />
                            <span>View</span>
                          </a>
                          <a
                            href={v.filePath}
                            download={v.originalName}
                            className="btn btn-ghost"
                            style={{ padding: '0.2rem 0.45rem', fontSize: '0.75rem' }}
                          >
                            <LuDownload size={13} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
