import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword(email.trim());
      setResult(data);
    } catch (err) {
      setError(err.message || 'Could not process password recovery request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container" style={{ paddingBlock: '4rem', maxWidth: 460 }}>
      <div className="surface-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: '0 0 0.35rem', fontSize: '1.5rem' }}>Reset your password</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            Enter your email address and we&apos;ll generate a password reset link.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {result && (
          <div className="alert alert-success">
            <p style={{ margin: 0 }}>{result.message}</p>
            {result.devResetToken && (
              <p style={{ margin: '0.6rem 0 0' }}>
                Dev mode link:{' '}
                <Link to={`/reset-password/${result.devResetToken}`} className="mono">
                  Reset password now
                </Link>
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label htmlFor="forgot-email" className="form-label">
              Email address
            </label>
            <input
              id="forgot-email"
              type="email"
              className="form-input"
              placeholder="name@organization.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Generating...' : 'Send reset link'}
          </button>
        </form>

        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Remembered your password? <Link to="/login">Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
