import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/api';

export default function ForgotPasswordPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(null);

  async function handleRequestCode(e) {
    e.preventDefault();
    setError('');
    setInfo(null);

    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.forgotPassword(email.trim());
      setInfo(data);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Could not send verification code.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetSubmit(e) {
    e.preventDefault();
    setError('');

    if (!code.trim() || code.trim().length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await authApi.resetPassword({
        email: email.trim(),
        code: code.trim(),
        password,
      });
      setUser(data.user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container" style={{ paddingBlock: '4rem', maxWidth: 460 }}>
      <div
        className="surface-card"
        style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
      >
        <div>
          <h1 style={{ margin: '0 0 0.35rem', fontSize: '1.5rem' }}>
            {step === 1 ? 'Reset your password' : 'Enter verification code'}
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            {step === 1
              ? "Enter your email address and we'll generate a 6-digit verification code."
              : `Enter the 6-digit code for ${email} and choose a new password.`}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {info && (
          <div className="alert alert-success">
            <p style={{ margin: 0 }}>{info.message}</p>
            {info.devResetCode && (
              <p style={{ margin: '0.5rem 0 0' }}>
                Dev mode code: <strong className="mono">{info.devResetCode}</strong>
              </p>
            )}
          </div>
        )}

        {step === 1 ? (
          <form
            onSubmit={handleRequestCode}
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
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
              {submitting ? 'Sending code...' : 'Send 6-digit code'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleResetSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div className="form-group">
              <label htmlFor="reset-code" className="form-label">
                6-digit verification code
              </label>
              <input
                id="reset-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="form-input mono"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reset-password" className="form-label">
                New password
              </label>
              <input
                id="reset-password"
                type="password"
                className="form-input"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reset-confirm" className="form-label">
                Confirm new password
              </label>
              <input
                id="reset-confirm"
                type="password"
                className="form-input"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Resetting password...' : 'Reset password'}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setStep(1);
                setError('');
                setInfo(null);
              }}
            >
              Use a different email
            </button>
          </form>
        )}

        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Remembered your password? <Link to="/login">Back to sign in</Link>
        </p>
      </div>
    </main>
  );
}
