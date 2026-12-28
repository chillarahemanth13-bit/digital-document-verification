import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  LuArrowLeft,
  LuCircleAlert,
  LuCircleCheck,
  LuCircleX,
  LuFileCheck,
  LuKeyRound,
  LuQrCode,
  LuSearch,
  LuShieldCheck,
} from 'react-icons/lu';
import { verifyApi } from '../../services/api';
import '../reviewer/ReviewerQueuePanel.css';

export default function VerifyDocumentPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(token || '');
  const [loading, setLoading] = useState(Boolean(token));
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    setLoading(true);
    setError('');
    verifyApi
      .checkToken(token)
      .then((res) => {
        if (active) setResult(res);
      })
      .catch((err) => {
        if (active) {
          setResult(null);
          setError(err.message || 'Verification record not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  }

  const rec = result?.record;

  return (
    <div className="container" style={{ paddingBlock: '2.5rem', maxWidth: '820px' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <Link
          to="/"
          className="btn btn-secondary"
          style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }}
        >
          <LuArrowLeft size={14} />
          <span>Back to Home</span>
        </Link>
      </div>

      <section className="surface-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <span
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LuQrCode size={20} />
          </span>
          <div>
            <p className="eyebrow-mono" style={{ margin: 0 }}>PUBLIC VERIFICATION PORTAL</p>
            <h1 style={{ margin: 0, fontSize: '1.45rem' }}>Verify Digital Document</h1>
          </div>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          Enter a Document ID (e.g., <span className="mono">DOC-2026-20622</span>) or scan a QR
          verification token to confirm authenticity and digital signature integrity.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}
        >
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <LuSearch
              size={15}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="rq-search-input"
              placeholder="Enter Document ID or QR verification token..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Document ID or QR token"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <LuShieldCheck size={16} />
            <span>Verify Record</span>
          </button>
        </form>

        {loading && (
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Checking verification registry...</p>
        )}

        {!loading && error && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '1rem 1.2rem',
              borderRadius: '10px',
              background: 'var(--error-soft)',
              color: 'var(--error)',
              border: '1px solid rgba(248, 113, 113, 0.35)',
            }}
          >
            <LuCircleX size={20} style={{ flexShrink: 0 }} />
            <div>
              <strong>Verification Failed</strong>
              <div style={{ fontSize: '0.86rem' }}>{error}</div>
            </div>
          </div>
        )}

        {!loading && rec && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '1rem 1.25rem',
                borderRadius: '10px',
                background: result.valid ? 'var(--success-soft)' : 'var(--warning-soft)',
                color: result.valid ? 'var(--success)' : 'var(--warning)',
                border: `1px solid ${result.valid ? 'var(--success-border)' : 'var(--warning-border)'}`,
              }}
            >
              {result.valid ? (
                <LuCircleCheck size={22} style={{ flexShrink: 0 }} />
              ) : (
                <LuCircleAlert size={22} style={{ flexShrink: 0 }} />
              )}
              <div>
                <strong style={{ fontSize: '1rem' }}>
                  {result.valid
                    ? 'Authentic & Digitally Signed Document'
                    : `Document Status: ${rec.status}`}
                </strong>
                <div style={{ fontSize: '0.85rem' }}>
                  {result.valid
                    ? 'This document has passed verification and carries a valid digital signature.'
                    : 'This document has not yet received final approval.'}
                </div>
              </div>
            </div>

            <div className="rq-fields-grid">
              <div className="rq-field-box">
                <span className="rq-field-label">Document ID</span>
                <span className="rq-field-val mono">{rec.documentId}</span>
              </div>
              <div className="rq-field-box">
                <span className="rq-field-label">Title</span>
                <span className="rq-field-val">{rec.title}</span>
              </div>
              <div className="rq-field-box">
                <span className="rq-field-label">Applicant</span>
                <span className="rq-field-val">
                  {rec.ownerName}
                  {rec.ownerOrganization ? ` (${rec.ownerOrganization})` : ''}
                </span>
              </div>
              <div className="rq-field-box">
                <span className="rq-field-label">Category &amp; Version</span>
                <span className="rq-field-val">
                  {rec.category} • v{rec.currentVersion || 1}
                </span>
              </div>
              <div className="rq-field-box">
                <span className="rq-field-label">
                  <LuFileCheck size={12} />
                  <span>Reviewed By</span>
                </span>
                <span className="rq-field-val">{rec.verifiedByName || '—'}</span>
              </div>
              <div className="rq-field-box">
                <span className="rq-field-label">
                  <LuKeyRound size={12} />
                  <span>Approved &amp; Signed By</span>
                </span>
                <span className="rq-field-val">
                  {rec.signedByName
                    ? `${rec.signedByName} (${new Date(rec.signedAt).toLocaleDateString()})`
                    : 'Pending'}
                </span>
              </div>
            </div>

            {rec.signatureHash && (
              <div className="rq-field-box">
                <span className="rq-field-label">Digital Signature ({rec.algorithm})</span>
                <span className="rq-field-val mono" style={{ fontSize: '0.78rem' }}>
                  {rec.signatureHash}
                </span>
              </div>
            )}

            <div className="rq-field-box">
              <span className="rq-field-label">File SHA-256 Digest</span>
              <span className="rq-field-val mono" style={{ fontSize: '0.78rem' }}>
                {rec.fileHash}
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
