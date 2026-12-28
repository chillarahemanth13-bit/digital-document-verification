import { useCallback, useEffect, useState } from 'react';
import { LuRefreshCw, LuSearch, LuShield, LuUserCheck, LuUserX } from 'react-icons/lu';
import SuccessToast from '../../components/SuccessToast';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/api';
import '../reviewer/ReviewerQueuePanel.css';

const ROLES = ['user', 'reviewer', 'approver', 'admin'];

export default function AdminUsersPanel({ onUserUpdated }) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.listUsers();
      setUsers(res.users || []);
    } catch (err) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleRoleChange(userId, newRole) {
    setBusyId(userId);
    setError('');
    try {
      const res = await adminApi.updateUserRole(userId, newRole);
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.user : u)));
      setToast(`Updated ${res.user.name}'s role to ${newRole}.`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      setError(err.message || 'Could not update role');
    } finally {
      setBusyId('');
    }
  }

  async function handleStatusToggle(userId, nextActive) {
    setBusyId(userId);
    setError('');
    try {
      const res = await adminApi.updateUserStatus(userId, nextActive);
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.user : u)));
      setToast(`${res.user.name} is now ${nextActive ? 'Active' : 'Suspended'}.`);
      if (onUserUpdated) onUserUpdated();
    } catch (err) {
      setError(err.message || 'Could not update account status');
    } finally {
      setBusyId('');
    }
  }

  const filtered = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.organization?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="rq-panel">
      <SuccessToast message={toast} onClose={() => setToast('')} />

      <div className="rq-filters">
        <div className="rq-search-wrap">
          <LuSearch size={15} className="rq-search-icon" />
          <input
            type="text"
            className="rq-search-input"
            placeholder="Search users by name, email, or organization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search users"
          />
        </div>

        <select
          className="rq-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
        >
          <option value="">All Roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </option>
          ))}
        </select>

        <button type="button" className="btn btn-secondary" onClick={loadUsers} disabled={loading}>
          <LuRefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="rq-table-wrap">
        {loading ? (
          <div className="rq-empty">Loading users...</div>
        ) : filtered.length === 0 ? (
          <div className="rq-empty">No users match the current filter.</div>
        ) : (
          <table className="rq-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Manage Access</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const isSelf = currentUser?.id === u._id || currentUser?._id === u._id;
                return (
                  <tr key={u._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div className="rq-doc-sub">{u.email}</div>
                    </td>
                    <td>
                      <select
                        className="rq-select"
                        style={{ minWidth: 125, padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                        value={u.role}
                        disabled={busyId === u._id || isSelf}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        aria-label={`Role for ${u.name}`}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span
                        className={`rq-pill ${u.isActive ? 'rq-pill-approved' : 'rq-pill-rejected'}`}
                      >
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="rq-doc-sub">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      {isSelf ? (
                        <span className="rq-doc-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <LuShield size={13} /> Current Admin
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={`btn ${u.isActive ? 'rq-btn-reject' : 'rq-btn-verify'}`}
                          style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                          disabled={busyId === u._id}
                          onClick={() => handleStatusToggle(u._id, !u.isActive)}
                        >
                          {u.isActive ? <LuUserX size={14} /> : <LuUserCheck size={14} />}
                          <span>{u.isActive ? 'Suspend' : 'Activate'}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
