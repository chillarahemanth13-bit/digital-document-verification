import { useCallback, useEffect, useState } from 'react';
import {
  LuBuilding2,
  LuCalendar,
  LuCircleAlert,
  LuCircleCheck,
  LuCircleX,
  LuCopy,
  LuEye,
  LuFileSearch,
  LuFileText,
  LuHash,
  LuMessageSquare,
  LuRefreshCw,
  LuScanText,
  LuSearch,
  LuSparkles,
  LuUser,
  LuX,
} from 'react-icons/lu';
import SuccessToast from '../../components/SuccessToast';
import { categoriesApi, reviewerApi } from '../../services/api';
import './ReviewerQueuePanel.css';

const STATUS_CSS = {
  Submitted: 'submitted',
  'Under Review': 'under_review',
  'Correction Required': 'correction_required',
  Approved: 'approved',
  Rejected: 'rejected',
};

function statusClass(status) {
  return STATUS_CSS[status] || String(status || '').toLowerCase().replace(/\s+/g, '_');
}

function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function ReviewerQueuePanel({ mode = 'queue', onActionSuccess }) {
  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState(
    mode === 'corrections' ? 'Correction Required' : ''
  );
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [inspection, setInspection] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [quickOcrId, setQuickOcrId] = useState('');
  const [ocrRunning, setOcrRunning] = useState(false);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [showRawText, setShowRawText] = useState(true);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    setStatusFilter(mode === 'corrections' ? 'Correction Required' : '');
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
      const res = await reviewerApi.getQueue({
        status: statusFilter,
        category: categoryFilter,
        q: searchQuery.trim(),
        date: dateFilter,
      });
      let docs = res.documents || [];
      if (mode === 'comments') {
        docs = docs.filter((d) => d.comments && d.comments.length > 0);
      }
      setDocuments(docs);
    } catch (err) {
      setError(err.message || 'Failed to load verification queue');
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
    setShowRawText(true);
    try {
      const res = await reviewerApi.getDocument(docId);
      setInspection({
        document: res.document,
        duplicateMatches: res.duplicateMatches || [],
      });
    } catch (err) {
      setError(err.message || 'Failed to load document details');
    } finally {
      setInspectLoading(false);
    }
  }

  async function handleQuickOcr(docId) {
    setQuickOcrId(docId);
    setError('');
    try {
      await reviewerApi.runOcr(docId);
      setToastMessage('OCR analysis & field extraction completed.');
      await loadQueue();
      if (onActionSuccess) onActionSuccess();
    } catch (err) {
      setError(err.message || 'OCR analysis failed');
    } finally {
      setQuickOcrId('');
    }
  }

  async function handleRunOcr() {
    if (!inspection?.document?._id) return;
    setOcrRunning(true);
    setActionError('');
    try {
      const res = await reviewerApi.runOcr(inspection.document._id);
      setInspection((prev) => ({ ...prev, document: res.document }));
      setShowRawText(true);
      setToastMessage('OCR analysis & field extraction completed.');
      loadQueue();
    } catch (err) {
      setActionError(err.message || 'OCR analysis failed');
    } finally {
      setOcrRunning(false);
    }
  }

  async function handleCopyRawText() {
    const text = inspection?.document?.ocrAnalysis?.rawText;
    if (!text || !navigator?.clipboard) return;
    try {
      await navigator.clipboard.writeText(text);
      setToastMessage('Extracted OCR text copied to clipboard.');
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  }

  async function handleAction(action) {
    if (!inspection?.document?._id) return;
    if (action === 'request_correction' && !commentText.trim()) {
      setActionError('Please enter a comment explaining what needs correction.');
      return;
    }
    setActionSubmitting(true);
    setActionError('');
    try {
      const res = await reviewerApi.submitAction(inspection.document._id, {
        action,
        comment: commentText.trim(),
      });
      setInspection((prev) => ({ ...prev, document: res.document }));
      setCommentText('');
      const labels = {
        start_review: 'Document moved to Under Review.',
        verify: 'Document verified successfully.',
        request_correction: 'Correction request sent to applicant.',
        reject: 'Document marked as rejected.',
      };
      setToastMessage(labels[action] || 'Review action saved.');
      loadQueue();
      if (onActionSuccess) onActionSuccess();
    } catch (err) {
      setActionError(err.message || 'Failed to submit review action');
    } finally {
      setActionSubmitting(false);
    }
  }

  const doc = inspection?.document;
  const ocr = doc?.ocrAnalysis;
  const fields = ocr?.extractedFields || {};
  const confidenceVal =
    typeof ocr?.confidence === 'number' ? Math.round(ocr.confidence) : null;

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
          <option value="Submitted">Submitted</option>
          <option value="Under Review">Under Review</option>
          <option value="Correction Required">Correction Required</option>
          <option value="Approved">Verified / Approved</option>
          <option value="Rejected">Rejected</option>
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

        <button
          type="button"
          className="btn btn-secondary"
          onClick={loadQueue}
          disabled={loading}
        >
          <LuRefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="rq-table-wrap">
        {loading ? (
          <div className="rq-empty">Loading verification queue...</div>
        ) : documents.length === 0 ? (
          <div className="rq-empty">No documents match the current filters.</div>
        ) : (
          <table className="rq-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Applicant</th>
                <th>{mode === 'ocr' ? 'SHA-256 Digest' : 'Category'}</th>
                <th>
                  {mode === 'comments'
                    ? 'Latest Comment'
                    : mode === 'corrections'
                      ? 'Correction Note'
                      : 'OCR & Extraction'}
                </th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((item) => {
                const ocrStatus = item.ocrAnalysis?.status || 'pending';
                const extractedName = item.ocrAnalysis?.extractedFields?.holderName;
                const certNum = item.ocrAnalysis?.extractedFields?.certificateNumber;
                const applicantName = item.owner?.name || item.userId?.name || 'Applicant';
                const applicantEmail = item.owner?.email || item.userId?.email || '—';
                const latestComment = item.comments?.[item.comments.length - 1];
                return (
                  <tr key={item._id}>
                    <td>
                      <div className="rq-doc-cell">
                        <span className="rq-doc-icon">
                          <LuFileText size={17} />
                        </span>
                        <div>
                          <div className="rq-doc-title">{item.title}</div>
                          <div className="rq-doc-sub mono">
                            {item.documentId} • {item.originalName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="rq-applicant-cell">
                        <span className="rq-avatar-dot">{getInitials(applicantName)}</span>
                        <div>
                          <div style={{ fontWeight: 500 }}>{applicantName}</div>
                          <div className="rq-doc-sub">{applicantEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {mode === 'ocr' ? (
                        <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                          {item.fileHash ? `${item.fileHash.slice(0, 14)}...` : '—'}
                        </span>
                      ) : (
                        item.category
                      )}
                    </td>
                    <td>
                      {mode === 'comments' || mode === 'corrections' ? (
                        latestComment ? (
                          <div>
                            <div style={{ fontSize: '0.83rem', fontWeight: 500 }}>
                              {latestComment.message}
                            </div>
                            <div className="rq-doc-sub">
                              {latestComment.authorName || 'Reviewer'} •{' '}
                              {item.comments.length} comment(s)
                            </div>
                          </div>
                        ) : (
                          <span className="rq-doc-sub">No comments yet</span>
                        )
                      ) : (
                        <>
                          <span className={`rq-pill rq-pill-ocr-${ocrStatus}`}>
                            <LuScanText size={12} />
                            <span>{ocrStatus}</span>
                          </span>
                          {(extractedName || certNum) && (
                            <div className="rq-doc-sub">
                              {extractedName || ''}
                              {extractedName && certNum ? ' • ' : ''}
                              {certNum ? `#${certNum}` : ''}
                            </div>
                          )}
                        </>
                      )}
                    </td>
                    <td>
                      <span className={`rq-pill rq-pill-${statusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        {mode === 'ocr' && (
                          <button
                            type="button"
                            className="rq-ocr-btn"
                            onClick={() => handleQuickOcr(item._id)}
                            disabled={quickOcrId === item._id}
                          >
                            <LuScanText size={14} />
                            <span>{quickOcrId === item._id ? 'Running...' : 'Run OCR'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="rq-inspect-btn"
                          onClick={() => openInspection(item._id)}
                          disabled={inspectLoading}
                        >
                          <LuEye size={14} />
                          <span>Inspect</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {doc && (
        <div
          className="rq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect ${doc.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspection(null);
          }}
        >
          <div className="rq-modal">
            <header className="rq-modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>
                  {doc.title}
                </h2>
                <div className="rq-doc-sub mono">
                  {doc.documentId} • {doc.originalName} • v
                  {doc.currentVersion || doc.version || 1}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className={`rq-pill rq-pill-${statusClass(doc.status)}`}>
                  {doc.status}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.42rem 0.7rem' }}
                  onClick={() => setInspection(null)}
                  aria-label="Close inspection"
                >
                  <LuX size={16} />
                </button>
              </div>
            </header>

            <div className="rq-modal-body">
              <div className="rq-preview-col">
                <div className="rq-preview-frame-wrap">
                  {doc.mimeType === 'application/pdf' ? (
                    <iframe
                      title={doc.title}
                      src={doc.filePath}
                      className="rq-preview-iframe"
                    />
                  ) : (
                    <img
                      src={doc.filePath}
                      alt={doc.title}
                      className="rq-preview-img"
                    />
                  )}
                </div>
                <div className="rq-meta-strip">
                  <div>
                    <span className="rq-field-label">Applicant</span>
                    <span className="rq-field-val">
                      {doc.owner?.name || doc.userId?.name || 'Applicant'} (
                      {doc.owner?.email || doc.userId?.email || '—'})
                    </span>
                  </div>
                  <div>
                    <span className="rq-field-label">Category</span>
                    <span className="rq-field-val">{doc.category}</span>
                  </div>
                  <div>
                    <span className="rq-field-label">Submitted On</span>
                    <span className="rq-field-val">{formatDate(doc.createdAt)}</span>
                  </div>
                  <div>
                    <span className="rq-field-label">SHA-256 Digest</span>
                    <span className="rq-field-val mono" style={{ fontSize: '0.73rem' }}>
                      {doc.fileHash?.slice(0, 24)}...
                    </span>
                  </div>
                </div>
              </div>

              <div className="rq-inspect-col">
                {inspection.duplicateMatches?.length > 0 && (
                  <div className="rq-dup-alert">
                    <LuCopy size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <strong>Potential Duplicate Detected:</strong> Matching SHA-256
                      hash found in{' '}
                      {inspection.duplicateMatches
                        .map((m) => `${m.documentId} (${m.title})`)
                        .join(', ')}
                      .
                    </div>
                  </div>
                )}

                <section className="rq-card rq-card-ocr">
                  <div className="rq-card-head">
                    <h3 className="rq-card-title">
                      <LuSparkles size={16} style={{ color: '#2563eb' }} />
                      <span>AI OCR &amp; Extracted Data</span>
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className={`rq-pill rq-pill-ocr-${ocr?.status || 'pending'}`}>
                        {ocr?.status || 'pending'}
                        {confidenceVal !== null ? ` • ${confidenceVal}%` : ''}
                      </span>
                      <button
                        type="button"
                        className="rq-ocr-btn"
                        onClick={handleRunOcr}
                        disabled={ocrRunning}
                      >
                        <LuScanText size={14} />
                        <span>{ocrRunning ? 'Running OCR...' : 'Run OCR'}</span>
                      </button>
                    </div>
                  </div>

                  {confidenceVal !== null && (
                    <div className="rq-confidence-bar" title={`OCR Confidence: ${confidenceVal}%`}>
                      <div
                        className="rq-confidence-fill"
                        style={{ width: `${Math.min(100, Math.max(0, confidenceVal))}%` }}
                      />
                    </div>
                  )}

                  {ocr?.status === 'failed' && (
                    <div className="alert-error" style={{ margin: 0 }}>
                      OCR failed: {ocr.error || 'Unable to extract text from file.'}
                    </div>
                  )}

                  <div className="rq-fields-grid">
                    <div className="rq-field-box">
                      <span className="rq-field-label">
                        <LuUser size={11} />
                        <span>Holder / Person Name</span>
                      </span>
                      <span
                        className={`rq-field-val ${
                          fields.holderName ? '' : 'rq-field-empty'
                        }`}
                      >
                        {fields.holderName || 'Not detected'}
                      </span>
                    </div>

                    <div className="rq-field-box">
                      <span className="rq-field-label">
                        <LuHash size={11} />
                        <span>Certificate / ID Number</span>
                      </span>
                      <span
                        className={`rq-field-val mono ${
                          fields.certificateNumber ? '' : 'rq-field-empty'
                        }`}
                      >
                        {fields.certificateNumber || 'Not detected'}
                      </span>
                    </div>

                    <div className="rq-field-box">
                      <span className="rq-field-label">
                        <LuCalendar size={11} />
                        <span>Detected Dates</span>
                      </span>
                      <span
                        className={`rq-field-val ${
                          fields.dates?.length ? '' : 'rq-field-empty'
                        }`}
                      >
                        {fields.dates?.length ? fields.dates.join(', ') : 'Not detected'}
                      </span>
                    </div>

                    <div className="rq-field-box">
                      <span className="rq-field-label">
                        <LuBuilding2 size={11} />
                        <span>Issuer / Organization</span>
                      </span>
                      <span
                        className={`rq-field-val ${
                          fields.issuer ? '' : 'rq-field-empty'
                        }`}
                      >
                        {fields.issuer || 'Not detected'}
                      </span>
                    </div>
                  </div>

                  {fields.otherIdentifiers?.length > 0 && (
                    <div className="rq-field-box">
                      <span className="rq-field-label">Other Identifiers</span>
                      <span className="rq-field-val mono">
                        {fields.otherIdentifiers.join(', ')}
                      </span>
                    </div>
                  )}

                  <div className="rq-raw-box">
                    <div className="rq-raw-header">
                      <span>Extracted OCR Text</span>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        {ocr?.rawText && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
                            onClick={handleCopyRawText}
                          >
                            <LuCopy size={12} />
                            <span>Copy</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}
                          onClick={() => setShowRawText((v) => !v)}
                        >
                          <span>{showRawText ? 'Hide' : 'Show'}</span>
                        </button>
                      </div>
                    </div>
                    {showRawText && (
                      <pre className="rq-raw-text">
                        {ocrRunning
                          ? 'Scanning document and extracting text...'
                          : ocr?.rawText
                            ? ocr.rawText
                            : 'No text extracted yet. Click "Run OCR" above to extract text from this document.'}
                      </pre>
                    )}
                  </div>
                </section>

                <section className="rq-card">
                  <div className="rq-card-head">
                    <h3 className="rq-card-title">
                      <LuMessageSquare size={16} />
                      <span>Verification Decision &amp; Feedback</span>
                    </h3>
                  </div>

                  {actionError && (
                    <div className="alert-error" style={{ margin: 0 }}>
                      {actionError}
                    </div>
                  )}

                  <textarea
                    className="rq-textarea"
                    placeholder="Add verification notes, correction instructions, or rejection reason..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    aria-label="Review comment"
                  />

                  <div className="rq-action-row">
                    {doc.status === 'Submitted' && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => handleAction('start_review')}
                        disabled={actionSubmitting}
                      >
                        <LuFileSearch size={15} />
                        <span>Start Review</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn rq-btn-verify"
                      onClick={() => handleAction('verify')}
                      disabled={actionSubmitting}
                    >
                      <LuCircleCheck size={15} />
                      <span>Verify Document</span>
                    </button>

                    <button
                      type="button"
                      className="btn rq-btn-correction"
                      onClick={() => handleAction('request_correction')}
                      disabled={actionSubmitting}
                    >
                      <LuCircleAlert size={15} />
                      <span>Request Correction</span>
                    </button>

                    <button
                      type="button"
                      className="btn rq-btn-reject"
                      onClick={() => handleAction('reject')}
                      disabled={actionSubmitting}
                    >
                      <LuCircleX size={15} />
                      <span>Reject</span>
                    </button>
                  </div>

                  {doc.verification?.verifiedByName && (
                    <div className="rq-doc-sub">
                      Verified by <strong>{doc.verification.verifiedByName}</strong> on{' '}
                      {formatDate(doc.verification.verifiedAt)}
                    </div>
                  )}

                  {doc.comments?.length > 0 && (
                    <div className="rq-comment-list">
                      {doc.comments.map((c, idx) => (
                        <div key={`${c.createdAt}-${idx}`} className="rq-comment-item">
                          <div className="rq-comment-meta">
                            <strong>{c.authorName || 'Reviewer'}</strong>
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
