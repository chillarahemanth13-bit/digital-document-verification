import { useCallback, useEffect, useState } from 'react';
import { LuRefreshCw, LuScrollText, LuSearch } from 'react-icons/lu';
import { adminApi } from '../../services/api';
import '../reviewer/ReviewerQueuePanel.css';

export default function AdminAuditPanel() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getAuditLogs({
        action: actionFilter,
        q: search.trim(),
      });
      setLogs(res.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [actionFilter, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="rq-panel">
      <div className="rq-filters">
        <div className="rq-search-wrap">
          <LuSearch size={15} className="rq-search-icon" />
          <input
            type="text"
            className="rq-search-input"
            placeholder="Search audit logs by actor, document ID, or details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search audit logs"
          />
        </div>

        <select
          className="rq-select"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          aria-label="Filter by action"
        >
          <option value="">All Actions</option>
          <option value="DOCUMENT_VERIFIED_BY_REVIEWER">Reviewer Verified</option>
          <option value="CORRECTION_REQUESTED">Correction Requested</option>
          <option value="DOCUMENT_APPROVED_SIGNED">Approved &amp; Signed</option>
          <option value="DOCUMENT_REJECTED_BY_REVIEWER">Rejected by Reviewer</option>
          <option value="DOCUMENT_REJECTED_BY_APPROVER">Rejected by Approver</option>
          <option value="USER_ROLE_UPDATED">User Role Updated</option>
          <option value="SYSTEM_SETTINGS_UPDATED">Settings Updated</option>
        </select>

        <button type="button" className="btn btn-secondary" onClick={loadLogs} disabled={loading}>
          <LuRefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="rq-table-wrap">
        {loading ? (
          <div className="rq-empty">Loading audit trail...</div>
        ) : logs.length === 0 ? (
          <div className="rq-empty">No audit events recorded yet for these filters.</div>
        ) : (
          <table className="rq-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Document</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="rq-doc-sub">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{log.actorName || 'System'}</div>
                    <div className="rq-doc-sub">{log.actorRole}</div>
                  </td>
                  <td>
                    <span className="rq-pill rq-pill-submitted">
                      <LuScrollText size={12} />
                      <span>{log.action}</span>
                    </span>
                  </td>
                  <td className="mono" style={{ fontSize: '0.78rem' }}>
                    {log.documentId || '—'}
                  </td>
                  <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {log.details || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
