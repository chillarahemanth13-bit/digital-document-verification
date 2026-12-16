import { useEffect, useState } from 'react';
import { LuEye, LuFileImage, LuFileText, LuSearch, LuTrash2 } from 'react-icons/lu';
import DocumentPreviewModal from '../../components/DocumentPreviewModal';
import { categoriesApi, documentsApi } from '../../services/api';
import './MySubmissionsPanel.css';

const STATUSES = ['All', 'Submitted', 'Under Review', 'Correction Required', 'Approved', 'Rejected'];

const STATUS_CLASS = {
  Submitted: 'subs-status-submitted',
  'Under Review': 'subs-status-review',
  'Correction Required': 'subs-status-correction',
  Approved: 'subs-status-approved',
  Rejected: 'subs-status-rejected',
};

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MySubmissionsPanel() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [categories, setCategories] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    let active = true;
    categoriesApi
      .list()
      .then((res) => {
        if (active && res.categories) setCategories(res.categories);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      documentsApi
        .getMyDocuments({ category, status, q: search })
        .then((res) => {
          if (active) {
            setDocuments(res.documents || []);
            setError('');
          }
        })
        .catch((err) => {
          if (active) setError(err.message || 'Could not load submissions.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, status, search]);

  async function handleDelete(doc) {
    setError('');
    try {
      await documentsApi.deleteDocument(doc._id);
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      if (previewDoc?._id === doc._id) setPreviewDoc(null);
    } catch (err) {
      setError(err.message || 'Could not delete document.');
    }
  }

  return (
    <>
      <section className="subs-card">
        <div className="subs-controls">
          <div className="subs-search-wrap">
            <LuSearch size={15} className="subs-search-icon" />
            <input
              type="search"
              className="form-input"
              placeholder="Search by title, filename, or DOC-ID..."
              aria-label="Search submissions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-input"
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="subs-status-pills" role="group" aria-label="Filter by status">
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`doc-filter-pill ${status === st ? 'active' : ''}`}
              onClick={() => setStatus(st)}
            >
              {st}
            </button>
          ))}
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Loading submissions...
          </p>
        ) : documents.length === 0 ? (
          <div className="doc-empty-state">
            <LuFileText size={28} style={{ opacity: 0.45 }} />
            <strong style={{ color: 'var(--text-primary)' }}>No matching documents</strong>
            <span>Try adjusting your search or filter, or submit a new document.</span>
          </div>
        ) : (
          <div className="subs-table-wrap">
            <table className="subs-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>ID</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc._id} className="subs-row">
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <span className="doc-list-icon" aria-hidden="true">
                          {doc.mimeType === 'application/pdf' ? (
                            <LuFileText size={15} />
                          ) : (
                            <LuFileImage size={15} />
                          )}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{doc.title}</div>
                          <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {formatBytes(doc.fileSize)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: '0.78rem' }}>
                      {doc.documentId}
                    </td>
                    <td>{doc.category}</td>
                    <td>
                      <span className={`subs-status-badge ${STATUS_CLASS[doc.status] || 'subs-status-submitted'}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div className="subs-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '0.32rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => setPreviewDoc(doc)}
                        >
                          <LuEye size={14} />
                          <span>Preview</span>
                        </button>
                        {doc.status === 'Submitted' && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ padding: '0.32rem' }}
                            onClick={() => handleDelete(doc)}
                            aria-label={`Delete ${doc.title}`}
                          >
                            <LuTrash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
    </>
  );
}
