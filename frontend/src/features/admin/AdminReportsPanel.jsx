import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LuDownload, LuFileText } from 'react-icons/lu';
import { adminApi } from '../../services/api';

const STATUS_COLORS = {
  Submitted: '#1d4ed8',
  'Under Review': '#0284c7',
  'Correction Required': '#b45309',
  Approved: '#15803d',
  Rejected: '#b91c1c',
};

export default function AdminReportsPanel() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getReports()
      .then((res) => {
        if (active) setReports(res.reports);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load reports');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function exportCsv() {
    if (!reports) return;
    const rows = [
      ['Metric', 'Name', 'Count'],
      ['Summary', 'Total Documents', reports.totalDocuments],
      ['Summary', 'Digitally Signed Documents', reports.signedDocuments],
      ...(reports.byStatus || []).map((s) => ['Status', s.name, s.count]),
      ...(reports.byCategory || []).map((c) => ['Category', c.name, c.count]),
      ...(reports.byOcr || []).map((o) => ['OCR', o.name, o.count]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `docverify-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <section className="surface-card" style={{ padding: '1.5rem' }}>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Generating analytics report...</p>
      </section>
    );
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const byStatus = reports?.byStatus || [];
  const byCategory = reports?.byCategory || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div
        className="surface-card"
        style={{
          padding: '1.15rem 1.35rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Reports &amp; Analytics</h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Total documents: <strong>{reports?.totalDocuments || 0}</strong> • Digitally signed:{' '}
            <strong>{reports?.signedDocuments || 0}</strong>
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={exportCsv}>
          <LuDownload size={15} />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="dash-overview-split">
        <section className="surface-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ margin: '0 0 0.9rem', fontSize: '0.98rem' }}>Documents by Status</h3>
          {byStatus.length === 0 ? (
            <div className="doc-empty-state">
              <LuFileText size={24} style={{ opacity: 0.45 }} />
              <span>No status data available yet.</span>
            </div>
          ) : (
            <div style={{ width: '100%', height: 270 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byStatus}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {byStatus.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="surface-card" style={{ padding: '1.5rem' }}>
          <h3 style={{ margin: '0 0 0.9rem', fontSize: '0.98rem' }}>Documents by Category</h3>
          {byCategory.length === 0 ? (
            <div className="doc-empty-state">
              <LuFileText size={24} style={{ opacity: 0.45 }} />
              <span>No category data available yet.</span>
            </div>
          ) : (
            <div style={{ width: '100%', height: 270 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory} margin={{ top: 10, right: 16, left: -10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Documents" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
