import { useEffect, useState } from 'react';
import { LuCircleCheck, LuEye, LuMessageSquare, LuRefreshCw, LuUpload } from 'react-icons/lu';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';
import SuccessToast from '../../components/SuccessToast';
import { documentsApi } from '../../services/api';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export default function CorrectionRequestsPanel() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const [filesById, setFilesById] = useState({});
  const [notesById, setNotesById] = useState({});
  const [uploadingId, setUploadingId] = useState('');

  useEffect(() => {
    let active = true;
    documentsApi
      .getMyDocuments({ status: 'Correction Required' })
      .then((res) => {
        if (active) setDocuments(res.documents || []);
      })
      .catch((err) => {
        if (active) setNotice({ type: 'error', text: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleFileChange(docId, file) {
    setNotice(null);
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setNotice({ type: 'error', text: 'Only PDF, JPG, JPEG, and PNG files are allowed.' });
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setNotice({ type: 'error', text: 'File must be 10 MB or smaller.' });
      return;
    }
    setFilesById((prev) => ({ ...prev, [docId]: file }));
  }

  async function handleReupload(e, doc) {
    e.preventDefault();
    setNotice(null);
    const file = filesById[doc._id];
    if (!file) {
      setNotice({ type: 'error', text: 'Please select a revised file to upload.' });
      return;
    }

    setUploadingId(doc._id);
    try {
      const res = await documentsApi.reupload(doc._id, {
        file,
        note: (notesById[doc._id] || '').trim(),
      });
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      setNotice({
        type: 'success',
        text: `Re-uploaded ${res.document.title} (v${res.document.currentVersion}). Status reset to Submitted.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not re-upload document.' });
    } finally {
      setUploadingId('');
    }
  }

  return (
    <>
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
            <h2 style={{ margin: '0 0 0.2rem', fontSize: '1.02rem' }}>Correction Requests</h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Review requested changes and upload a revised version while keeping previous versions.
            </p>
          </div>
          <span className="doc-format-chip">{documents.length} pending</span>
        </div>

        {notice?.type === 'error' && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            {notice.text}
          </div>
        )}

        <SuccessToast
          message={notice?.type === 'success' ? notice.text : ''}
          onClose={() => setNotice(null)}
        />

        {loading ? (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Loading correction requests...
          </p>
        ) : documents.length === 0 ? (
          <div className="doc-empty-state">
            <LuCircleCheck size={28} style={{ color: 'var(--success)', opacity: 0.8 }} />
            <strong style={{ color: 'var(--text-primary)' }}>No correction requests</strong>
            <span>All your documents are either up to date or awaiting review.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {documents.map((doc) => {
              const latestFeedback =
                [...(doc.comments || [])].reverse().find((c) => c.authorRole !== 'user') ||
                doc.comments?.[doc.comments.length - 1];

              return (
                <article
                  key={doc._id}
                  style={{
                    border: '1px solid var(--warning-border)',
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: 'var(--bg)',
                    padding: '1.2rem',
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
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{doc.title}</div>
                      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        {doc.documentId} • {doc.category} • Current: v{doc.currentVersion || 1}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="subs-status-badge subs-status-correction">
                        Correction Required
                      </span>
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

                  {latestFeedback && (
                    <div
                      style={{
                        padding: '0.75rem 0.9rem',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--warning-soft)',
                        border: '1px solid var(--warning-border)',
                        fontSize: '0.84rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontWeight: 600,
                          color: 'var(--warning)',
                          marginBottom: '0.25rem',
                        }}
                      >
                        <LuMessageSquare size={14} />
                        <span>
                          {latestFeedback.authorName} ({latestFeedback.authorRole})
                        </span>
                      </div>
                      <p style={{ margin: 0, color: 'var(--text-primary)' }}>
                        {latestFeedback.message}
                      </p>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => handleReupload(e, doc)}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr auto',
                      gap: '0.65rem',
                      alignItems: 'end',
                    }}
                  >
                    <div className="form-group">
                      <label htmlFor={`reupload-file-${doc._id}`} className="form-label">
                        Revised file (PDF, JPG, PNG)
                      </label>
                      <input
                        id={`reupload-file-${doc._id}`}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="form-input"
                        style={{ padding: '0.42rem 0.6rem' }}
                        onChange={(e) => handleFileChange(doc._id, e.target.files?.[0])}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor={`reupload-note-${doc._id}`} className="form-label">
                        Revision note (optional)
                      </label>
                      <input
                        id={`reupload-note-${doc._id}`}
                        type="text"
                        className="form-input"
                        placeholder="e.g. Uploaded clearer scan with seal visible"
                        value={notesById[doc._id] || ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [doc._id]: e.target.value }))
                        }
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={uploadingId === doc._id || !filesById[doc._id]}
                    >
                      {uploadingId === doc._id ? <LuRefreshCw size={15} /> : <LuUpload size={15} />}
                      <span>{uploadingId === doc._id ? 'Uploading...' : 'Re-upload'}</span>
                    </button>
                  </form>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
    </>
  );
}
