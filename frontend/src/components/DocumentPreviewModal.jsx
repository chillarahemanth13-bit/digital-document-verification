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
              <span className="preview-meta-label">Category</span>
              <span className="preview-meta-val">{doc.category}</span>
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
          </aside>
        </div>
      </div>
    </div>
  );
}
