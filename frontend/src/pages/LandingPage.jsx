import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LuArrowRight,
  LuCircleCheck,
  LuFileCheck2,
  LuFileSearch,
  LuFileText,
  LuMoon,
  LuQrCode,
  LuShieldCheck,
  LuSun,
  LuUpload,
  LuUserCheck,
} from 'react-icons/lu';
import heroCertificateImg from '../assets/hero-certificate.png';
import pipelineReviewerImg from '../assets/pipeline-reviewer.png';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './LandingPage.css';

const PIPELINE_STEPS = [
  {
    num: '01',
    title: 'Upload & Quality Validation',
    desc: 'Detects unreadable scans, low-resolution captures, missing pages, and unsupported formats prior to queue assignment.',
  },
  {
    num: '02',
    title: 'OCR Extraction & Duplicate Hash Detection',
    desc: 'Extracts holder names, issue dates, and certificate IDs into structured fields while flagging duplicate SHA-256 file hashes.',
  },
  {
    num: '03',
    title: 'Reviewer Inspection & Correction Loop',
    desc: 'Provides side-by-side document preview, inline field comments, and tracked revision re-uploads when discrepancies appear.',
  },
  {
    num: '04',
    title: 'Multi-Level Sign-Off & QR Verification',
    desc: 'Applies a tamper-evident digital signature from authorized approvers and generates a scannable public verification page.',
  },
];

const ROLE_WORKSPACES = [
  {
    title: 'Applicant (User)',
    icon: LuUpload,
    badge: 'Revision Requested • 1 File',
    badgeClass: 'role-badge-warning',
    desc: 'Upload PDF, JPG, or PNG documents, review OCR-extracted metadata before submission, track stage-by-stage progress, and re-upload corrected scans when flagged.',
    scope: 'SCOPE: OWN SUBMISSIONS',
    tag: 'PDF / JPG / PNG',
  },
  {
    title: 'Reviewer',
    icon: LuFileSearch,
    badge: '14 Pending Inspection',
    badgeClass: 'role-badge-primary',
    desc: 'Compare original document scans side-by-side against OCR-extracted fields, verify duplicate hash alerts, leave inline annotations, and escalate verified packets.',
    scope: 'SCOPE: ASSIGNED QUEUE',
    tag: 'SIDE-BY-SIDE OCR',
  },
  {
    title: 'Approver',
    icon: LuUserCheck,
    badge: '6 Ready for Sign-Off',
    badgeClass: 'role-badge-success',
    desc: 'Execute final or multi-tier institutional sign-off, bind cryptographic digital signatures to approved records, and authorize public QR verification pages.',
    scope: 'SCOPE: SIGN-OFF AUTHORITY',
    tag: 'ED25519 SIGNATURE',
  },
  {
    title: 'Administrator',
    icon: LuShieldCheck,
    badge: 'Audit Log Active',
    badgeClass: 'role-badge-success',
    desc: 'Configure document type schemas, manage approval chains and role assignments, enforce retention policies, and export immutable compliance audit trails.',
    scope: 'SCOPE: SYSTEM GOVERNANCE',
    tag: 'IMMUTABLE TRAIL',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [scrollY, setScrollY] = useState(0);
  const [docIdInput, setDocIdInput] = useState('');
  const [verifyNotice, setVerifyNotice] = useState(null);
  const [policyNotice, setPolicyNotice] = useState('');

  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    function handleScroll() {
      setScrollY(window.scrollY);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  function handleVerifyLookup(e) {
    e.preventDefault();
    const cleaned = docIdInput.trim().toUpperCase();
    if (!cleaned) {
      setVerifyNotice({
        type: 'error',
        text: 'Please enter a Document ID (for example, DOC-2026-88412).',
      });
      return;
    }
    setVerifyNotice({
      type: 'success',
      text: `Public verification registry lookup for ${cleaned} will connect once document records are enabled.`,
    });
  }

  const heroPhotoOffset = Math.min(scrollY * 0.06, 28);
  const heroCardOffset = Math.min(scrollY * -0.04, 0) || Math.max(scrollY * -0.04, -20);
  const pipelinePhotoOffset = Math.max(Math.min((scrollY - 600) * 0.04, 18), -18);

  return (
    <div className="landing-page">
      {/* 1. Top Navigation Bar */}
      <header className="landing-nav">
        <div className="container landing-nav-inner">
          <Link to="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <LuFileCheck2 size={18} />
            </span>
            <span>DocVerify</span>
          </Link>

          <nav className="landing-nav-links" aria-label="Landing navigation">
            <a href="#workflow">Workflow</a>
            <a href="#roles">Roles</a>
            <a href="#verify-qr">Verify QR</a>
            <a href="#security">Security</a>
          </nav>

          <div className="landing-nav-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
              title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            >
              {theme === 'light' ? <LuMoon size={16} /> : <LuSun size={16} />}
            </button>
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* 2. Asymmetric Two-Column Hero Section */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow-mono">DIGITAL DOCUMENT VERIFICATION &amp; APPROVAL</p>
              <h1 className="hero-title">
                Verify official records with a transparent, auditable trail.
              </h1>
              <p className="hero-desc">
                Submit PDF, JPG, or PNG credentials for automated OCR field extraction, duplicate
                SHA-256 hash screening, and structured multi-level review. Every approved record
                receives a cryptographic digital signature and a public QR verification page for
                instant third-party validation.
              </p>
              <div className="hero-actions">
                <Link to="/register" className="btn btn-primary">
                  <LuFileText size={16} />
                  <span>Submit a Document</span>
                  <LuArrowRight size={15} />
                </Link>
                <a href="#verify-qr" className="btn btn-secondary">
                  <LuQrCode size={16} />
                  <span>Verify by Document ID</span>
                </a>
              </div>
            </div>

            <div className="hero-visual">
              <div
                className="hero-photo-wrap"
                style={{ transform: `translate3d(0, ${heroPhotoOffset}px, 0)` }}
              >
                <img
                  src={heroCertificateImg}
                  alt="Official stamped degree certificate and identity document on an architectural desk"
                  className="hero-photo"
                />
              </div>

              <div
                className="hero-status-card"
                style={{ transform: `translate3d(0, ${heroCardOffset}px, 0)` }}
              >
                <div className="status-card-top">
                  <div className="status-file-row">
                    <span className="file-icon-box" aria-hidden="true">
                      <LuFileText size={17} />
                    </span>
                    <div>
                      <div className="status-filename">Degree_Certificate_2025.pdf</div>
                      <div className="status-filemeta">DOC-2026-88412 • 1.42 MB</div>
                    </div>
                  </div>
                  <span className="badge-approved">
                    <LuCircleCheck size={13} />
                    <span>Approved • Digitally Signed</span>
                  </span>
                </div>

                <div className="status-card-body">
                  <div className="status-fields">
                    <div>
                      <div className="field-k">Holder Name</div>
                      <div className="field-v">Elena M. Vance</div>
                    </div>
                    <div>
                      <div className="field-k">Certificate No</div>
                      <div className="field-v">REG-2025-09418</div>
                    </div>
                    <div>
                      <div className="field-k">Issue Date</div>
                      <div className="field-v">2025-06-14</div>
                    </div>
                    <div>
                      <div className="field-k">SHA-256 Digest</div>
                      <div className="field-v field-v-success">8f4e2a...b04d2</div>
                    </div>
                  </div>

                  <div className="qr-mini-box" aria-label="Verification QR preview">
                    <LuQrCode size={46} strokeWidth={1.6} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Verification Pipeline Section */}
        <section id="workflow" className="pipeline-section">
          <div className="container pipeline-grid">
            <div className="pipeline-left">
              <div
                className="pipeline-photo-wrap"
                style={{ transform: `translate3d(0, ${pipelinePhotoOffset}px, 0)` }}
              >
                <img
                  src={pipelineReviewerImg}
                  alt="Compliance reviewer inspecting a digital document on a desktop monitor"
                  className="pipeline-photo"
                />
              </div>

              <div className="ocr-log-card">
                <div className="ocr-log-head">
                  <span className="ocr-log-title">OCR EXTRACTION &amp; HASH LOG</span>
                  <span className="ocr-log-ok">0 DUPLICATES</span>
                </div>
                <div className="ocr-log-rows">
                  <div className="ocr-log-row">
                    <span className="ocr-time">[14:02:11 UTC]</span>
                    <span className="ocr-msg">Format check: PDF/A-1b (300 DPI)</span>
                  </div>
                  <div className="ocr-log-row">
                    <span className="ocr-time">[14:02:12 UTC]</span>
                    <span className="ocr-msg">SHA-256: 8f4e2a19...b04d2 (Unique)</span>
                  </div>
                  <div className="ocr-log-row">
                    <span className="ocr-time">[14:02:13 UTC]</span>
                    <span className="ocr-msg">OCR Fields: 3/3 extracted (0.992)</span>
                  </div>
                  <div className="ocr-log-row">
                    <span className="ocr-time">[14:04:08 UTC]</span>
                    <span className="ocr-msg ocr-msg-ok">Signed: Ed25519 • QR Issued</span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <p className="eyebrow-mono">VERIFICATION PIPELINE</p>
              <h2 className="section-heading">How Verification Works</h2>
              <p className="section-sub">
                Every submitted file passes through four deterministic validation and sign-off
                stages before a public verification URL is issued.
              </p>

              <div className="pipeline-steps">
                {PIPELINE_STEPS.map((step) => (
                  <div className="pipeline-step" key={step.num}>
                    <span className="step-num">{step.num}</span>
                    <div>
                      <h3 className="step-title">{step.title}</h3>
                      <p className="step-desc">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Role-Based Workspaces Section */}
        <section id="roles" className="roles-section">
          <div className="container">
            <p className="eyebrow-mono">ROLE-BASED WORKSPACES</p>
            <h2 className="section-heading">Dedicated views for every custody stage</h2>
            <p className="section-sub">
              Permissions, review queues, and audit actions are strictly scoped to each
              institutional role.
            </p>

            <div className="roles-grid">
              {ROLE_WORKSPACES.map((role) => {
                const Icon = role.icon;
                return (
                  <article className="role-card" key={role.title}>
                    <div>
                      <div className="role-card-head">
                        <div className="role-title-wrap">
                          <Icon size={18} className="role-title-icon" aria-hidden="true" />
                          <h3 className="role-title">{role.title}</h3>
                        </div>
                        <span className={`role-badge ${role.badgeClass}`}>{role.badge}</span>
                      </div>
                      <p className="role-desc">{role.desc}</p>
                    </div>
                    <div className="role-card-foot">
                      <span>{role.scope}</span>
                      <span>{role.tag}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Public QR Verification Strip */}
        <section id="verify-qr" className="verify-section">
          <div className="container">
            <div className="verify-box">
              <div className="verify-left">
                <div className="verify-qr-icon" aria-hidden="true">
                  <LuQrCode size={46} strokeWidth={1.6} />
                </div>
                <div>
                  <p className="eyebrow-mono">PUBLIC VERIFICATION REGISTRY</p>
                  <h2 className="verify-title">Verify an Approved Document</h2>
                  <p className="verify-sub">
                    Scan an issued QR code or enter a Document ID to confirm signature validity and
                    SHA-256 integrity.
                  </p>
                </div>
              </div>

              <form className="verify-form" onSubmit={handleVerifyLookup}>
                <label htmlFor="doc-id-lookup" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
                  Document ID
                </label>
                <input
                  id="doc-id-lookup"
                  type="text"
                  className="form-input mono"
                  placeholder="Enter Document ID, e.g. DOC-2026-88412"
                  value={docIdInput}
                  onChange={(e) => setDocIdInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  Verify
                </button>
              </form>
            </div>

            {verifyNotice && (
              <div
                className={`alert verify-feedback ${
                  verifyNotice.type === 'error' ? 'alert-error' : 'alert-success'
                }`}
              >
                {verifyNotice.text}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* 6. Structured Legal, Policies & Compliance Footer */}
      <footer id="security" className="landing-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Link to="/" className="brand-link">
                <span className="brand-mark" aria-hidden="true">
                  <LuFileCheck2 size={18} />
                </span>
                <span>DocVerify</span>
              </Link>
              <p className="footer-brand-desc">
                Built for verifiable record custody, role-based review, and tamper-evident
                approvals.
              </p>
            </div>

            <div>
              <h3 className="footer-col-title">PLATFORM</h3>
              <ul className="footer-links">
                <li><a href="#workflow">Workflow</a></li>
                <li><a href="#roles">Role Dashboards</a></li>
                <li><a href="#verify-qr">QR Verification</a></li>
                <li><Link to="/login">Sign In</Link></li>
                <li><Link to="/register">Create Account</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">LEGAL &amp; POLICIES</h3>
              <ul className="footer-links">
                <li><button type="button" onClick={() => setPolicyNotice('Privacy Policy: Documents and personal data are encrypted in transit and scoped strictly to authorized verification roles.')}>Privacy Policy</button></li>
                <li><button type="button" onClick={() => setPolicyNotice('Terms of Service: Users are responsible for the authenticity of submitted records.')}>Terms of Service</button></li>
                <li><button type="button" onClick={() => setPolicyNotice('Cookie Policy: DocVerify uses strictly necessary httpOnly session cookies for authentication.')}>Cookie Policy</button></li>
                <li><button type="button" onClick={() => setPolicyNotice('Data Retention & Deletion Policy: Audit logs and approved records follow institutional retention schedules.')}>Data Retention &amp; Deletion Policy</button></li>
                <li><button type="button" onClick={() => setPolicyNotice('Acceptable Use Policy: Automated abuse or submission of forged records is prohibited.')}>Acceptable Use Policy</button></li>
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">TRUST &amp; SECURITY</h3>
              <ul className="footer-links">
                <li><button type="button" onClick={() => setPolicyNotice('Audit Log Standards: All uploads, views, comments, and status transitions are timestamped.')}>Audit Log Standards</button></li>
                <li><button type="button" onClick={() => setPolicyNotice('Digital Signature Disclosure: Approved documents are cryptographically signed and verifiable via QR.')}>Digital Signature Disclosure</button></li>
                <li><button type="button" onClick={() => setPolicyNotice('Accessibility Statement: Built with semantic HTML, keyboard navigation, and light/dark contrast modes.')}>Accessibility Statement</button></li>
                <li><a href="mailto:compliance@docverify.local">Contact Compliance Team</a></li>
              </ul>
            </div>
          </div>

          {policyNotice && (
            <div className="alert alert-success" style={{ marginTop: '1rem' }}>
              {policyNotice}
            </div>
          )}

          <div className="footer-bottom">
            <span>© DocVerify Systems Inc. All rights reserved.</span>
            <button
              type="button"
              className="cookie-link-btn"
              onClick={() =>
                setPolicyNotice(
                  'Cookie Preferences: Strictly necessary authentication cookies are active.'
                )
              }
            >
              Cookie Preferences
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
