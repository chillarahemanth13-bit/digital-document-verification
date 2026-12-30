import { useCallback, useEffect, useState } from 'react';
import {
  LuCircleAlert,
  LuCircleCheck,
  LuCircleX,
  LuCopy,
  LuExternalLink,
  LuEye,
  LuFileText,
  LuKeyRound,
  LuQrCode,
  LuRefreshCw,
  LuSearch,
  LuShieldCheck,
  LuX,
} from 'react-icons/lu';
import SuccessToast from '../../components/SuccessToast';
import { approverApi, categoriesApi } from '../../services/api';
import '../reviewer/ReviewerQueuePanel.css';

function statusClass(status) {
  return String(status || '')
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

export default function ApproverQueuePanel({ mode = 'pending', onActionSuccess }) {
  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState(
    mode === 'pending'
      ? 'Under Review'
      : mode === 'signatures' || mode === 'qr'
        ? 'Approved'
        : ''
  );
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [inspection, setInspection] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (mode === 'pending') setStatusFilter('Under Review');
    else if (mode === 'signatures' || mode === 'qr') setStatusFilter('Approved');
    else setStatusFilter('');
  }, [mode]);

  useEffect(() => {
    categoriesApi
      .list()
      .then((res) => setCategories(res.categories || []))
      .catch(() => setCategories([]));
  }, []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await approverApi.getQueue({
        status: statusFilter,
        category: categoryFilter,
        q: searchQuery.trim(),
        date: dateFilter,
      });
      let docs = res.documents || [];
      if (mode === 'signatures') {
        docs = docs.filter((d) => Boolean(d.digitalSignature?.signatureHash));
      } else if (mode === 'qr') {
        docs = docs.filter((d) => Boolean(d.digitalSignature?.qrToken));
      } else if (mode === 'decisions') {
        docs = docs.filter((d) =>
          ['Approved', 'Rejected', 'Correction Required'].includes(d.status)
        );
      }
      setDocuments(docs);
    } catch (err) {
      setError(err.message || 'Failed to load approver queue');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, searchQuery, dateFilter, mode]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  async function openInspection(docId) {
    setInspectLoading(true);
    setActionError('');
    setCommentText('');
    try {
      const res = await approverApi.getDocument(docId);
      setInspection({
        document: res.document,
        duplicateMatches: res.duplicateMatches || [],
      });
    } catch (err) {
      setError(err.message || 'Failed to load document');
    } finally {
      setInspectLoading(false);
    }
  }

  async function handleDecision(action) {
    if (!inspection?.document?._id) return;
    if ((action === 'request_correction' || action === 'reject') && !commentText.trim()) {
      setActionError('Please enter a reason/comment for this decision.');
      return;
    }
    setSubmitting(true);
    setActionError('');
    try {
      const res = await approverApi.decide(inspection.document._id, {
        action,
        comment: commentText.trim(),
      });
      setInspection((prev) => ({ ...prev, document: res.document }));
      setCommentText('');
      const msgs = {
        approve: 'Document approved, digitally signed, and QR code issued.',
        request_correction: 'Correction request sent to applicant.',
        reject: 'Document rejected.',
      };
      setToastMessage(msgs[action] || 'Decision recorded.');
      loadQueue();
      if (onActionSuccess) onActionSuccess();
    } catch (err) {
      setActionError(err.message || 'Failed to record decision');
    } finally {
      setSubmitting(false);
    }
  }

  async function copyText(text, label) {
    if (!text || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(text);
      setToastMessage(`${label} copied to clipboard.`);
    } catch {
      // Ignore clipboard failures
    }
  }

  const doc = inspection?.document;
  const sig = doc?.digitalSignature;

  return (
    <div className="rq-panel">
      <SuccessToast message={toastMessage} onClose={() => setToastMessage('')} />

      <div className="rq-filters">
        <div className="rq-search-wrap">
          <LuSearch size={15} className="rq-search-icon" />
          <input
            type="text"
            className="rq-search-input"
            placeholder="Search by user, document ID, title, or filename..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search documents"
          />
        </div>

        <select
          className="rq-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="Under Review">Under Review (Ready)</option>
          <option value="Approved">Approved</option>
          <option value="Correction Required">Correction Required</option>
          <option value="Rejected">Rejected</option>
          <option value="Submitted">Submitted</option>
        </select>

        <select
          className="rq-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id || cat.name} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          className="rq-select"
          style={{ minWidth: 145 }}
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by submission date"
        />

        <button type="button" className="btn btn-secondary" onClick={loadQueue} disabled={loading}>
          <LuRefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {mode === 'qr' ? (
        loading ? (
          <div className="rq-empty surface-card">Loading QR verification records...</div>
        ) : documents.length === 0 ? (
          <div className="rq-empty surface-card">
            No approved QR records yet. Approve a document from &ldquo;Ready for Sign-Off&rdquo; to
            generate its QR code.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '1rem',
            }}
          >
            {documents.map((item) => (
              <article key={item._id} className="rq-card" style={{ gap: '0.75rem' }}>
                <div className="rq-card-head">
                  <div>
                    <div className="rq-doc-title">{item.title}</div>
                    <div className="rq-doc-sub mono">{item.documentId}</div>
                  </div>
                  <span className="rq-pill rq-pill-approved">Approved</span>
                </div>

                {item.digitalSignature?.qrDataUrl && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      padding: '0.75rem',
                      background: '#ffffff',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <img
                      src={item.digitalSignature.qrDataUrl}
                      alt={`QR for ${item.documentId}`}
                      style={{ width: 150, height: 150 }}
                    />
                  </div>
                )}

                <div className="rq-doc-sub">
                  Signed by <strong>{item.digitalSignature?.signedByName || 'Approver'}</strong>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <a
                    href={`/verify/${encodeURIComponent(item.digitalSignature?.qrToken || item.documentId)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rq-inspect-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    <LuExternalLink size={14} />
                    <span>Verify Page</span>
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem 0.7rem', fontSize: '0.78rem' }}
                    onClick={() =>
                      copyText(
                        `${window.location.origin}/verify/${item.digitalSignature?.qrToken || item.documentId}`,
                        'Verification link'
                      )
                    }
                  >
                    <LuCopy size={13} />
                    <span>Copy Link</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="rq-table-wrap">
          {loading ? (
            <div className="rq-empty">Loading documents...</div>
          ) : documents.length === 0 ? (
            <div className="rq-empty">No documents match the current filters.</div>
          ) : (
            <table className="rq-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Applicant</th>
                  <th>{mode === 'signatures' ? 'Signature Hash' : 'Reviewer Check'}</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div className="rq-doc-cell">
                        <span className="rq-doc-icon">
                          <LuFileText size={17} />
                        </span>
                        <div>
                          <div className="rq-doc-title">{item.title}</div>
                          <div className="rq-doc-sub mono">
                            {item.documentId} • {item.category}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>{item.owner?.name || 'Applicant'}</div>
                      <div className="rq-doc-sub">{item.owner?.email || '—'}</div>
                    </td>
                    <td>
                      {mode === 'signatures' ? (
                        <div>
                          <div className="mono" style={{ fontSize: '0.76rem' }}>
                            {item.digitalSignature?.signatureHash?.slice(0, 22)}...
                          </div>
                          <div className="rq-doc-sub">
                            Signed by {item.digitalSignature?.signedByName || 'Approver'}
                          </div>
                        </div>
                      ) : item.verification?.verifiedByName ? (
                        <div>
                          <span className="rq-pill rq-pill-ocr-completed">
                            <LuShieldCheck size={12} />
                            <span>Verified</span>
                          </span>
                          <div className="rq-doc-sub">By {item.verification.verifiedByName}</div>
                        </div>
                      ) : (
                        <span className="rq-doc-sub">Awaiting Reviewer</span>
                      )}
                    </td>
                    <td>
                      <span className={`rq-pill rq-pill-${statusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="rq-inspect-btn"
                        onClick={() => openInspection(item._id)}
                        disabled={inspectLoading}
                      >
                        <LuEye size={14} />
                        <span>{item.status === 'Approved' ? 'View' : 'Sign Off'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {doc && (
        <div
          className="rq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Approve ${doc.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspection(null);
          }}
        >
          <div className="rq-modal">
            <header className="rq-modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>{doc.title}</h2>
                <div className="rq-doc-sub mono">
                  {doc.documentId} • {doc.originalName} • v{doc.currentVersion || 1}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className={`rq-pill rq-pill-${statusClass(doc.status)}`}>{doc.status}</span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.42rem 0.7rem' }}
                  onClick={() => setInspection(null)}
                  aria-label="Close modal"
                >
                  <LuX size={16} />
                </button>
              </div>
            </header>

            <div className="rq-modal-body">
              <div className="rq-preview-col">
                <div className="rq-preview-frame-wrap">
                  {doc.mimeType === 'application/pdf' ? (
                    <iframe title={doc.title} src={doc.filePath} className="rq-preview-iframe" />
                  ) : (
                    <img src={doc.filePath} alt={doc.title} className="rq-preview-img" />
                  )}
                </div>
                <div className="rq-meta-strip">
                  <div>
                    <span className="rq-field-label">Applicant</span>
                    <span className="rq-field-val">
                      {doc.owner?.name || 'Applicant'} ({doc.owner?.email || '—'})
                    </span>
                  </div>
                  <div>
                    <span className="rq-field-label">Reviewer Verification</span>
                    <span className="rq-field-val">
                      {doc.verification?.verifiedByName
                        ? `${doc.verification.verifiedByName} (${formatDate(doc.verification.verifiedAt)})`
                        : 'Not yet verified by reviewer'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rq-inspect-col">
                {sig?.signatureHash && (
                  <section className="rq-card rq-card-ocr">
                    <div className="rq-card-head">
                      <h3 className="rq-card-title">
                        <LuKeyRound size={16} style={{ color: 'var(--success)' }} />
                        <span>Digital Signature &amp; QR Record</span>
                      </h3>
                      <span className="rq-pill rq-pill-approved">{sig.algorithm}</span>
                    </div>
                    <div className="rq-field-box">
                      <span className="rq-field-label">Signature Hash</span>
                      <span className="rq-field-val mono" style={{ fontSize: '0.75rem' }}>
                        {sig.signatureHash}
                      </span>
                    </div>
                    {sig.qrDataUrl && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        <img
                          src={sig.qrDataUrl}
                          alt="Verification QR"
                          style={{
                            width: 110,
                            height: 110,
                            background: '#fff',
                            padding: 4,
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                          }}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                          <span className="rq-doc-sub">
                            Signed by <strong>{sig.signedByName}</strong>
                          </span>
                          <a
                            href={`/verify/${encodeURIComponent(sig.qrToken)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary"
                            style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                          >
                            <LuQrCode size={14} />
                            <span>Open Verification Page</span>
                          </a>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                <section className="rq-card">
                  <div className="rq-card-head">
                    <h3 className="rq-card-title">
                      <LuShieldCheck size={16} />
                      <span>Final Approval &amp; Sign-Off</span>
                    </h3>
                  </div>

                  {actionError && <div className="alert-error">{actionError}</div>}

                  <textarea
                    className="rq-textarea"
                    placeholder="Add approval notes, correction request, or rejection reason..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    aria-label="Approval notes"
                  />

                  <div className="rq-action-row">
                    <button
                      type="button"
                      className="btn rq-btn-verify"
                      onClick={() => handleDecision('approve')}
                      disabled={submitting}
                    >
                      <LuCircleCheck size={15} />
                      <span>Approve &amp; Digitally Sign</span>
                    </button>

                    <button
                      type="button"
                      className="btn rq-btn-correction"
                      onClick={() => handleDecision('request_correction')}
                      disabled={submitting}
                    >
                      <LuCircleAlert size={15} />
                      <span>Request Correction</span>
                    </button>

                    <button
                      type="button"
                      className="btn rq-btn-reject"
                      onClick={() => handleDecision('reject')}
                      disabled={submitting}
                    >
                      <LuCircleX size={15} />
                      <span>Reject</span>
                    </button>
                  </div>

                  {doc.comments?.length > 0 && (
                    <div className="rq-comment-list">
                      {doc.comments.map((c, idx) => (
                        <div key={`${c.createdAt}-${idx}`} className="rq-comment-item">
                          <div className="rq-comment-meta">
                            <strong>
                              {c.authorName} ({c.authorRole})
                            </strong>
                            <span>{formatDate(c.createdAt)}</span>
                          </div>
                          <div>{c.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
