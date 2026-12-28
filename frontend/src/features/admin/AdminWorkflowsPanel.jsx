import { useEffect, useState } from 'react';
import { LuGitBranch, LuSave } from 'react-icons/lu';
import SuccessToast from '../../components/SuccessToast';
import { adminApi } from '../../services/api';

export default function AdminWorkflowsPanel() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getSettings()
      .then((res) => {
        if (active) setSettings(res.settings);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load workflow settings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError('');
    try {
      const res = await adminApi.updateSettings({
        requireReviewerBeforeApprover: settings.requireReviewerBeforeApprover,
        autoRunOcrOnUpload: settings.autoRunOcrOnUpload,
        enableDigitalSignature: settings.enableDigitalSignature,
        enableQrVerification: settings.enableQrVerification,
        maxFileSizeMb: Number(settings.maxFileSizeMb) || 10,
      });
      setSettings(res.settings);
      setToast('Approval workflow and system settings saved.');
    } catch (err) {
      setError(err.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="surface-card" style={{ padding: '1.5rem' }}>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading workflow settings...</p>
      </section>
    );
  }

  return (
    <section className="surface-card" style={{ padding: '1.5rem', maxWidth: 760 }}>
      <SuccessToast message={toast} onClose={() => setToast('')} />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '1rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <LuGitBranch size={18} style={{ color: 'var(--primary)' }} />
          <div>
            <h2 style={{ margin: 0, fontSize: '1.02rem' }}>Approval Workflows &amp; Settings</h2>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Configure multi-level approval rules, OCR automation, and QR signature issuance.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {settings && (
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            {
              key: 'requireReviewerBeforeApprover',
              title: 'Require Reviewer Verification Before Approver Sign-Off',
              desc: 'Enforces two-level review: a Reviewer must verify the submission before an Approver can sign it.',
            },
            {
              key: 'autoRunOcrOnUpload',
              title: 'Automatic AI OCR on Document Upload',
              desc: 'Automatically extracts text and structured fields in the background when applicants upload files.',
            },
            {
              key: 'enableDigitalSignature',
              title: 'Issue HMAC-SHA256 Digital Signature on Approval',
              desc: 'Generates a cryptographic signature hash bound to the document digest and approver identity.',
            },
            {
              key: 'enableQrVerification',
              title: 'Generate Public QR Verification Code',
              desc: 'Produces a scannable QR code linked to the public /verify/:token verification page.',
            },
          ].map((item) => (
            <label
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
                padding: '0.9rem 1rem',
                borderRadius: '10px',
                border: '1px solid var(--border-strong)',
                background: 'var(--surface-subtle)',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  {item.desc}
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings[item.key])}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--primary)' }}
              />
            </label>
          ))}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              padding: '0.9rem 1rem',
              borderRadius: '10px',
              border: '1px solid var(--border-strong)',
              background: 'var(--surface-subtle)',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Maximum Upload Size (MB)</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Configured upload limit for applicant submissions (1–50 MB).
              </div>
            </div>
            <input
              type="number"
              min={1}
              max={50}
              className="rq-select"
              style={{ minWidth: 90, width: 90, textAlign: 'center' }}
              value={settings.maxFileSizeMb || 10}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, maxFileSizeMb: Number(e.target.value) }))
              }
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <LuSave size={15} />
              <span>{saving ? 'Saving...' : 'Save Workflow Settings'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
