import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuArrowLeft, LuEye, LuEyeOff, LuFileCheck2, LuMoon, LuSun } from 'react-icons/lu';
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

export default function SignUpPage() {
  const { register, loginWithGoogle } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [oauthNotice, setOauthNotice] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setOauthNotice('');

    if (!name.trim() || !email.trim() || !password) {
      setError('Name, email address, and password are required.');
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
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create account.');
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
      await loginWithGoogle({ idToken, rememberMe: true });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Google Sign-Up failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-split">
      {/* Left Visual Panel — matching Sign In photo */}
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
            <span className="auth-card-eyebrow">NEW APPLICANT ONBOARDING</span>
          </div>
          <p style={{ margin: 0, fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
            Submit &amp; track documents with cryptographic traceability.
          </p>
          <span className="auth-onboarding-badge">Instant Applicant Access • Audit-Logged</span>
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
            <h1 className="auth-heading">Create your DocVerify account</h1>
            <p className="auth-subtitle">
              Submit documents and track verification status in real time.
            </p>
          </div>

          <button type="button" className="btn btn-google" onClick={handleGoogleClick}>
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>

          {oauthNotice && <div className="alert alert-success">{oauthNotice}</div>}

          <div className="auth-divider">or sign up with email</div>

          {error && <div className="alert alert-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="signup-name" className="form-label">
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                className="form-input"
                placeholder="Hemanth Chillara"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="signup-email" className="form-label">
                Email address
              </label>
              <input
                id="signup-email"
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
              <label htmlFor="signup-phone" className="form-label">
                Phone number (optional)
              </label>
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                className="form-input"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="signup-password" className="form-label">
                Password
              </label>
              <div className="password-input-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="form-input"
                  placeholder="At least 6 characters"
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

            <div className="form-group">
              <label htmlFor="signup-confirm" className="form-label">
                Confirm password
              </label>
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="form-input"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch-text">
            Already have an account? <Link to="/login">Sign in</Link>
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
