import { useEffect, useRef, useState } from 'react';
import {
  LuBriefcase,
  LuFileImage,
  LuFileSpreadsheet,
  LuFileText,
  LuFolder,
  LuGraduationCap,
  LuShield,
  LuTrash2,
  LuUpload,
  LuX,
} from 'react-icons/lu';
import SuccessToast from '../../components/SuccessToast';
import { categoriesApi, documentsApi } from '../../services/api';
import './DocumentUploadPanel.css';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

const FALLBACK_CATEGORIES = [
  { name: 'Identity Proof', slug: 'identity-proof' },
  { name: 'Educational Certificates', slug: 'educational-certificates' },
  { name: 'Employment Records', slug: 'employment-records' },
  { name: 'Application Forms', slug: 'application-forms' },
  { name: 'Other', slug: 'other' },
];

const CATEGORY_ICONS = {
  'identity-proof': LuShield,
  'educational-certificates': LuGraduationCap,
  'employment-records': LuBriefcase,
  'application-forms': LuFileSpreadsheet,
};

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentUploadPanel() {
  const fileInputRef = useRef(null);

  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(FALLBACK_CATEGORIES[0].name);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  const [activeFilter, setActiveFilter] = useState('All');
  const [documents, setDocuments] = useState([]);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [loadingDocs, setLoadingDocs] = useState(true);

  useEffect(() => {
    let active = true;
    categoriesApi
      .list()
      .then((res) => {
        if (active && res.categories?.length) {
          setCategories(res.categories);
          setCategory(res.categories[0].name);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingDocs(true);
    documentsApi
      .getMyDocuments(activeFilter)
      .then((data) => {
        if (active) {
          setDocuments(data.documents || []);
          setCategoryCounts(data.categoryCounts || {});
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDocs(false);
      });
    return () => {
      active = false;
    };
  }, [activeFilter]);

  function validateAndSetFile(candidate) {
    setNotice(null);
    if (!candidate) return;

    if (!ALLOWED_TYPES.has(candidate.type)) {
      setNotice({
        type: 'error',
        text: 'Unsupported format. Please upload a PDF, JPG, JPEG, or PNG file.',
      });
      return;
    }

    if (candidate.size > MAX_SIZE_BYTES) {
      setNotice({
        type: 'error',
        text: 'File is too large. Maximum allowed size is 10 MB.',
      });
      return;
    }

    setFile(candidate);
    if (!title.trim()) {
      setTitle(candidate.name.replace(/\.[^/.]+$/, ''));
    }
  }

  function clearSelectedFile() {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleUpload(e) {
    e.preventDefault();
    setNotice(null);

    if (!file) {
      setNotice({ type: 'error', text: 'Please select a document file to upload.' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await documentsApi.upload({
        file,
        title: title.trim(),
        category,
        description: description.trim(),
      });
      setCategoryCounts((prev) => ({
        ...prev,
        [data.document.category]: (prev[data.document.category] || 0) + 1,
      }));
      if (activeFilter === 'All' || activeFilter === data.document.category) {
        setDocuments((prev) => [data.document, ...prev]);
      }
      setNotice({
        type: 'success',
        text: `Submitted ${data.document.originalName} (${data.document.documentId}).`,
      });
      clearSelectedFile();
      setTitle('');
      setDescription('');
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Document upload failed.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(doc) {
    setNotice(null);
    try {
      await documentsApi.deleteDocument(doc._id);
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      setCategoryCounts((prev) => ({
        ...prev,
        [doc.category]: Math.max((prev[doc.category] || 1) - 1, 0),
      }));
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not delete document.' });
    }
  }

  const totalCount = Object.values(categoryCounts).reduce((sum, n) => sum + n, 0);

  return (
    <div className="doc-upload-grid">
      {/* Left: Upload & Submission Form */}
      <section className="doc-card">
        <div className="doc-card-head">
          <div>
            <h2 className="doc-card-title">Upload Document</h2>
            <p className="doc-card-sub">
              Attach a readable scan or PDF and assign its verification category.
            </p>
          </div>
          <span className="doc-format-chip">MAX 10 MB</span>
        </div>

        {notice && notice.type === 'error' && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            {notice.text}
          </div>
        )}

        <SuccessToast
          message={notice?.type === 'success' ? notice.text : ''}
          onClose={() => setNotice(null)}
        />

        <form onSubmit={handleUpload}>
          {!file ? (
            <div
              role="button"
              tabIndex={0}
              className={`doc-dropzone ${dragging ? 'dragging' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                validateAndSetFile(e.dataTransfer.files?.[0]);
              }}
            >
              <span className="doc-dropzone-icon" aria-hidden="true">
                <LuUpload size={22} />
              </span>
              <p className="doc-dropzone-title">Drag &amp; drop a document, or click to browse</p>
              <p className="doc-dropzone-hint">Clear, uncropped scans up to 10 MB</p>
              <div className="doc-format-chips">
                <span className="doc-format-chip">PDF</span>
                <span className="doc-format-chip">JPG</span>
                <span className="doc-format-chip">JPEG</span>
                <span className="doc-format-chip">PNG</span>
              </div>
            </div>
          ) : (
            <div className="doc-selected-card">
              <div className="doc-selected-left">
                <span className="doc-selected-icon">
                  {file.type === 'application/pdf' ? <LuFileText size={20} /> : <LuFileImage size={20} />}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="doc-selected-name">{file.name}</div>
                  <div className="doc-selected-meta">
                    {file.type === 'application/pdf' ? 'PDF Document' : 'Image'} •{' '}
                    {formatBytes(file.size)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.65rem' }}
                onClick={clearSelectedFile}
                aria-label="Replace selected file"
              >
                <LuX size={15} />
                <span>Replace</span>
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            style={{ display: 'none' }}
            onChange={(e) => validateAndSetFile(e.target.files?.[0])}
          />

          <div className="doc-fields-stack">
            <div className="form-group">
              <span className="form-label">Document Category</span>
              <div className="doc-category-grid" role="group" aria-label="Document category">
                {categories.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.slug] || LuFolder;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      className={`doc-cat-card ${category === cat.name ? 'active' : ''}`}
                      onClick={() => setCategory(cat.name)}
                      title={cat.description || cat.name}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="doc-title" className="form-label">
                Document title
              </label>
              <input
                id="doc-title"
                type="text"
                className="form-input"
                placeholder="e.g. Bachelor Degree Certificate"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="doc-desc" className="form-label">
                Notes / Description (optional)
              </label>
              <textarea
                id="doc-desc"
                rows={2}
                className="form-input"
                placeholder="Add any context for the reviewer..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="doc-form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting || !file}>
              <LuUpload size={15} />
              <span>{submitting ? 'Submitting...' : 'Submit document'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Right: Recent Submissions organized by Category */}
      <section className="doc-card">
        <div className="doc-card-head">
          <div>
            <h3 className="doc-card-title">Recent Submissions</h3>
            <p className="doc-card-sub">Filter &amp; organize your uploaded documents by category.</p>
          </div>
          <span className="doc-format-chip">{totalCount}</span>
        </div>

        <div className="doc-filter-bar" role="group" aria-label="Filter by category">
          <button
            type="button"
            className={`doc-filter-pill ${activeFilter === 'All' ? 'active' : ''}`}
            onClick={() => setActiveFilter('All')}
          >
            All ({totalCount})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              className={`doc-filter-pill ${activeFilter === cat.name ? 'active' : ''}`}
              onClick={() => setActiveFilter(cat.name)}
            >
              {cat.name} ({categoryCounts[cat.name] || 0})
            </button>
          ))}
        </div>

        {loadingDocs ? (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Loading uploaded documents...
          </p>
        ) : documents.length === 0 ? (
          <div className="doc-empty-state">
            <LuFileText size={28} style={{ opacity: 0.45 }} />
            <strong style={{ color: 'var(--text-primary)' }}>
              {activeFilter === 'All' ? 'No documents yet' : `No documents in ${activeFilter}`}
            </strong>
            <span>Uploaded PDF, JPG, and PNG files will appear here.</span>
          </div>
        ) : (
          <div className="doc-list">
            {documents.map((doc) => (
              <div className="doc-list-item" key={doc._id}>
                <div className="doc-list-top">
                  <div className="doc-list-left">
                    <span className="doc-list-icon" aria-hidden="true">
                      {doc.mimeType === 'application/pdf' ? (
                        <LuFileText size={16} />
                      ) : (
                        <LuFileImage size={16} />
                      )}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="doc-list-title">{doc.title}</div>
                      <div className="doc-list-meta">
                        {doc.documentId} • {doc.category} • {formatBytes(doc.fileSize)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span className="doc-status-badge">{doc.status}</span>
                    {doc.status === 'Submitted' && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '0.25rem' }}
                        onClick={() => handleDelete(doc)}
                        aria-label={`Delete ${doc.title}`}
                      >
                        <LuTrash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="doc-list-foot">
                  <span>SHA-256: {doc.fileHash?.slice(0, 14)}...</span>
                  <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
