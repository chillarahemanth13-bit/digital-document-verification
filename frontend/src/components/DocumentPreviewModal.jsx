import { useEffect } from 'react';
import { LuDownload, LuExternalLink, LuX } from 'react-icons/lu';
import './DocumentPreviewModal.css';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentPreviewModal({ document: doc, onClose }) {
  useEffect(() => {
    if (!doc) return;
    function handleKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPdf = doc.mimeType === 'application/pdf';

  return (
    <div
      className="preview-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${doc.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="preview-modal">
        <header className="preview-header">
          <div className="preview-title-wrap">
            <h2 className="preview-title">{doc.title}</h2>
            <div className="preview-sub">
              {doc.documentId} • {doc.originalName}
            </div>
          </div>

          <div className="preview-actions">
            <a
              href={doc.filePath}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            >
              <LuExternalLink size={14} />
              <span>Open</span>
            </a>
            <a
              href={doc.filePath}
              download={doc.originalName}
              className="btn btn-primary"
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
            >
              <LuDownload size={14} />
              <span>Download</span>
            </a>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close preview"
            >
              <LuX size={16} />
            </button>
          </div>
        </header>

        <div className="preview-body">
          <div className="preview-stage">
            {isPdf ? (
              <iframe src={doc.filePath} title={doc.title} className="preview-pdf" />
            ) : (
              <img src={doc.filePath} alt={doc.title} className="preview-img" />
            )}
          </div>

          <aside className="preview-meta">
            <div className="preview-meta-item">
              <span className="preview-meta-label">Status</span>
              <span className="preview-meta-val" style={{ fontWeight: 600, color: 'var(--primary)' }}>
                {doc.status}
              </span>
            </div>

            <div className="preview-meta-item">
              <span className="preview-meta-label">Category &amp; Version</span>
              <span className="preview-meta-val">
                {doc.category} • <span className="mono">v{doc.currentVersion || 1}</span>
              </span>
            </div>

            <div className="preview-meta-item">
              <span className="preview-meta-label">Format &amp; Size</span>
              <span className="preview-meta-val mono">
                {doc.mimeType} • {formatBytes(doc.fileSize)}
              </span>
            </div>

            <div className="preview-meta-item">
              <span className="preview-meta-label">Submitted On</span>
              <span className="preview-meta-val">
                {new Date(doc.createdAt).toLocaleString()}
              </span>
            </div>

            <div className="preview-meta-item">
              <span className="preview-meta-label">SHA-256 Digest</span>
              <span className="preview-meta-val mono" style={{ fontSize: '0.74rem' }}>
                {doc.fileHash}
              </span>
            </div>

            {doc.description && (
              <div className="preview-meta-item">
                <span className="preview-meta-label">Notes</span>
                <span className="preview-meta-val">{doc.description}</span>
              </div>
            )}

            {doc.verification?.verifiedByName && (
              <div className="preview-meta-item">
                <span className="preview-meta-label">Verified By</span>
                <span className="preview-meta-val">
                  {doc.verification.verifiedByName}
                  {doc.verification.verifiedAt
                    ? ` (${new Date(doc.verification.verifiedAt).toLocaleDateString()})`
                    : ''}
                </span>
              </div>
            )}

            {doc.comments?.length > 0 && (
              <div className="preview-meta-item">
                <span className="preview-meta-label">Reviewer Feedback</span>
                <span className="preview-meta-val" style={{ fontSize: '0.82rem' }}>
                  {doc.comments[doc.comments.length - 1].message}
                </span>
              </div>
            )}

            {doc.digitalSignature?.qrDataUrl && (
              <div className="preview-meta-item">
                <span className="preview-meta-label">QR Verification</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                  <img
                    src={doc.digitalSignature.qrDataUrl}
                    alt={`QR for ${doc.documentId}`}
                    style={{
                      width: 112,
                      height: 112,
                      background: '#fff',
                      padding: 4,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                    }}
                  />
                  {doc.digitalSignature.signedByName && (
                    <span style={{ fontSize: '0.78rem' }}>
                      Signed by <strong>{doc.digitalSignature.signedByName}</strong>
                    </span>
                  )}
                  <a
                    href={`/verify/${encodeURIComponent(doc.digitalSignature.qrToken || doc.documentId)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '0.78rem', fontWeight: 600 }}
                  >
                    Open Verification Page
                  </a>
                </div>
              </div>
            )}

            {doc.ocrAnalysis?.status === 'completed' && doc.ocrAnalysis?.extractedFields && (
              <div className="preview-meta-item">
                <span className="preview-meta-label">AI Extracted Data</span>
                <div className="preview-meta-val" style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                  {doc.ocrAnalysis.extractedFields.holderName && (
                    <span><strong>Name:</strong> {doc.ocrAnalysis.extractedFields.holderName}</span>
                  )}
                  {doc.ocrAnalysis.extractedFields.certificateNumber && (
                    <span className="mono"><strong>ID / Cert #:</strong> {doc.ocrAnalysis.extractedFields.certificateNumber}</span>
                  )}
                  {doc.ocrAnalysis.extractedFields.dates?.length > 0 && (
                    <span><strong>Dates:</strong> {doc.ocrAnalysis.extractedFields.dates.join(', ')}</span>
                  )}
                  {doc.ocrAnalysis.extractedFields.issuer && (
                    <span><strong>Issuer:</strong> {doc.ocrAnalysis.extractedFields.issuer}</span>
                  )}
                  {!doc.ocrAnalysis.extractedFields.holderName &&
                    !doc.ocrAnalysis.extractedFields.certificateNumber &&
                    (!doc.ocrAnalysis.extractedFields.dates || doc.ocrAnalysis.extractedFields.dates.length === 0) &&
                    !doc.ocrAnalysis.extractedFields.issuer && (
                      <span style={{ color: 'var(--text-muted, #64748B)' }}>No structured fields detected</span>
                    )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
