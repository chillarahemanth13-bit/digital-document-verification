import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LuArrowLeft, LuCircleCheck, LuEye, LuEyeOff, LuFileCheck2, LuFileText, LuMoon, LuSun } from 'react-icons/lu';
import heroCertificateImg from '../../assets/hero-certificate.png';
import { signInWithGooglePopup } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import './AuthPages.css';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

export default function SignInPage() {
  const { login, loginWithGoogle } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [oauthNotice, setOauthNotice] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setOauthNotice('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password, rememberMe: rememberDevice });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleClick() {
    setError('');
    setOauthNotice('');
    setSubmitting(true);
    try {
      const idToken = await signInWithGooglePopup();
      await loginWithGoogle({ idToken, rememberMe: rememberDevice });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-split">
      {/* Left Visual Panel */}
      <aside className="auth-visual-panel">
        <img
          src={heroCertificateImg}
          alt="Official embossed degree certificate and compliance folder on an oak desk"
          className="auth-bg-photo"
        />
        <div className="auth-bg-overlay" aria-hidden="true" />

        <div className="auth-visual-top">
          <Link to="/" className="auth-brand-light">
            <span className="brand-mark" aria-hidden="true">
              <LuFileCheck2 size={18} />
            </span>
            <span>DocVerify</span>
          </Link>
          <Link to="/" className="auth-back-link">
            <LuArrowLeft size={14} />
            <span>Back to home</span>
          </Link>
        </div>

        <div className="auth-visual-card">
          <div className="auth-card-eyebrow-row">
            <span className="auth-card-eyebrow">ACTIVE AUDIT SESSION</span>
            <span className="auth-card-id">DOC-2026-88419</span>
          </div>

          <div className="auth-card-file">
            <span className="auth-card-file-icon" aria-hidden="true">
              <LuFileText size={15} />
            </span>
            <span>Academic_Transcript_2025.pdf</span>
          </div>

          <div className="auth-progress-track" aria-hidden="true">
            <div className="auth-progress-bar" />
          </div>

          <div className="auth-card-status">
            <LuCircleCheck size={14} />
            <span>SHA-256 Integrity Verified • Role-Based Access</span>
          </div>

          <p className="auth-card-caption">
            Every upload, review comment, and approval is logged with cryptographic traceability.
          </p>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="auth-form-panel">
        <div className="auth-panel-top">
          <Link to="/" className="auth-panel-mobile-brand">
            <span className="brand-mark" aria-hidden="true">
              <LuFileCheck2 size={16} />
            </span>
            <span>DocVerify</span>
          </Link>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          >
            {theme === 'light' ? <LuMoon size={16} /> : <LuSun size={16} />}
          </button>
        </div>

        <div className="auth-form-wrap">
          <div>
            <h1 className="auth-heading">Sign in to DocVerify</h1>
            <p className="auth-subtitle">
              Access your verification queue, document history, and role workspace.
            </p>
          </div>

          <button type="button" className="btn btn-google" onClick={handleGoogleClick}>
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>

          {oauthNotice && <div className="alert alert-success">{oauthNotice}</div>}

          <div className="auth-divider">or continue with email</div>

          {error && <div className="alert alert-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="signin-email" className="form-label">
                Email address
              </label>
              <input
                id="signin-email"
                type="email"
                autoComplete="email"
                className="form-input"
                placeholder="name@organization.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div className="auth-label-row">
                <label htmlFor="signin-password" className="form-label">
                  Password
                </label>
                <Link to="/forgot-password" className="auth-forgot-link">
                  Forgot password?
                </Link>
              </div>
              <div className="password-input-wrap">
                <input
                  id="signin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <LuEyeOff size={16} /> : <LuEye size={16} />}
                </button>
              </div>
            </div>

            <label className="auth-checkbox-row">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
              />
              <span>Keep me signed in on this device</span>
            </label>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="auth-switch-text">
            Don&apos;t have an account? <Link to="/register">Create an account</Link>
          </p>
        </div>

        <footer className="auth-panel-footer">
          <span className="mono">DOCVERIFY AUTH • TLS 1.3</span>
          <div className="auth-footer-links">
            <Link to="/#security">Privacy Policy</Link>
            <Link to="/#security">Terms of Service</Link>
            <Link to="/#security">Cookie Policy</Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
