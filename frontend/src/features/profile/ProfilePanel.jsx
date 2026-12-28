import { useEffect, useRef, useState } from 'react';
import {
  LuBuilding2,
  LuCalendar,
  LuCamera,
  LuCircleCheck,
  LuEye,
  LuEyeOff,
  LuMail,
  LuMapPin,
  LuPhone,
  LuShieldCheck,
  LuUpload,
  LuUser,
  LuX,
} from 'react-icons/lu';
import SuccessToast from '../../components/SuccessToast';
import { useAuth } from '../../context/AuthContext';
import { profileApi } from '../../services/api';
import './ProfilePanel.css';

function getInitials(name) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function ProfilePanel() {
  const { user, setUser } = useAuth();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setOrganization(user?.organization || '');
    setAddress(user?.address || '');
  }, [user]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileSelect(e) {
    const file = e.target.files?.[0];
    setAvatarMsg(null);
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setAvatarMsg({ type: 'error', text: 'Image must be 2 MB or smaller.' });
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function clearPendingAvatar() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleAvatarUpload() {
    if (!selectedFile) return;
    setAvatarMsg(null);
    setUploadingAvatar(true);

    try {
      const data = await profileApi.uploadAvatar(selectedFile);
      setUser(data.user);
      clearPendingAvatar();
      setAvatarMsg({ type: 'success', text: 'Profile picture updated.' });
    } catch (err) {
      setAvatarMsg({ type: 'error', text: err.message || 'Failed to upload profile picture.' });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileMsg(null);
    if (!name.trim()) {
      setProfileMsg({ type: 'error', text: 'Full name is required.' });
      return;
    }

    setSavingProfile(true);
    try {
      const data = await profileApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        organization: organization.trim(),
        address: address.trim(),
      });
      setUser(data.user);
      setProfileMsg({ type: 'success', text: 'Profile details saved.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message || 'Could not update profile.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      const data = await profileApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg({ type: 'success', text: data.message || 'Password updated.' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message || 'Could not update password.' });
    } finally {
      setSavingPassword(false);
    }
  }

  const activeAvatarSrc = previewUrl || user?.avatarUrl;

  return (
    <div className="profile-layout">
      {/* Top Identity Banner */}
      <section className="profile-banner">
        <div className="profile-identity">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar-circle">
              {activeAvatarSrc ? (
                <img src={activeAvatarSrc} alt={`${user?.name || 'User'} avatar`} />
              ) : (
                <span>{getInitials(user?.name)}</span>
              )}
            </div>
            <button
              type="button"
              className="profile-avatar-trigger"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Change profile picture"
              title="Choose photo (JPG, PNG, WEBP up to 2 MB)"
            >
              <LuCamera size={14} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="profile-hidden-input"
              onChange={handleFileSelect}
            />
          </div>

          <div className="profile-identity-meta">
            <div className="profile-identity-name-row">
              <h2 className="profile-identity-name">{user?.name}</h2>
              <span className="profile-role-badge">{user?.role}</span>
            </div>
            <div className="profile-identity-email">{user?.email}</div>
            <div className="profile-identity-sub">
              {user?.organization && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <LuBuilding2 size={13} />
                  {user.organization}
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <LuCalendar size={13} />
                Joined {formatDate(user?.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="profile-avatar-controls">
          {selectedFile ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAvatarUpload}
                disabled={uploadingAvatar}
              >
                <LuUpload size={15} />
                <span>{uploadingAvatar ? 'Saving...' : 'Save photo'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearPendingAvatar}
                disabled={uploadingAvatar}
              >
                <LuX size={15} />
                <span>Cancel</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <LuCamera size={15} />
              <span>Change photo</span>
            </button>
          )}
        </div>
      </section>

      {avatarMsg?.type === 'error' && (
        <div className="alert alert-error">{avatarMsg.text}</div>
      )}

      <SuccessToast
        message={
          avatarMsg?.type === 'success'
            ? avatarMsg.text
            : profileMsg?.type === 'success'
              ? profileMsg.text
              : passwordMsg?.type === 'success'
                ? passwordMsg.text
                : ''
        }
        onClose={() => {
          if (avatarMsg?.type === 'success') setAvatarMsg(null);
          if (profileMsg?.type === 'success') setProfileMsg(null);
          if (passwordMsg?.type === 'success') setPasswordMsg(null);
        }}
      />

      {/* Two-Column Content */}
      <div className="profile-columns">
        {/* Left: Personal & Contact Information */}
        <section className="profile-card">
          <div className="profile-card-head">
            <div>
              <h3 className="profile-card-title">Personal &amp; Contact Details</h3>
              <p className="profile-card-sub">
                Update your display name, contact number, organization, and address.
              </p>
            </div>
          </div>

          {profileMsg?.type === 'error' && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleProfileSubmit}>
            <div className="profile-form-grid">
              <div className="form-group">
                <label htmlFor="profile-name" className="form-label">
                  Full name
                </label>
                <div className="profile-input-icon-wrap">
                  <LuUser size={15} className="profile-input-icon" />
                  <input
                    id="profile-name"
                    type="text"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="profile-email" className="form-label">
                  Email address
                </label>
                <div className="profile-input-icon-wrap">
                  <LuMail size={15} className="profile-input-icon" />
                  <input
                    id="profile-email"
                    type="email"
                    className="form-input"
                    value={user?.email || ''}
                    disabled
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="profile-phone" className="form-label">
                  Phone number
                </label>
                <div className="profile-input-icon-wrap">
                  <LuPhone size={15} className="profile-input-icon" />
                  <input
                    id="profile-phone"
                    type="tel"
                    className="form-input"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="profile-org" className="form-label">
                  Organization / Department
                </label>
                <div className="profile-input-icon-wrap">
                  <LuBuilding2 size={15} className="profile-input-icon" />
                  <input
                    id="profile-org"
                    type="text"
                    className="form-input"
                    placeholder="e.g. Admissions Office"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group profile-form-full">
                <label htmlFor="profile-address" className="form-label">
                  Address
                </label>
                <div className="profile-input-icon-wrap">
                  <LuMapPin size={15} className="profile-input-icon" />
                  <input
                    id="profile-address"
                    type="text"
                    className="form-input"
                    placeholder="Street, City, State"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="profile-actions">
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </section>

        {/* Right: Account Summary & Security */}
        <div className="profile-side-col">
          <section className="profile-card">
            <div className="profile-card-head">
              <div>
                <h3 className="profile-card-title">Account Summary</h3>
                <p className="profile-card-sub">Current access &amp; sign-in method.</p>
              </div>
              <LuShieldCheck size={18} style={{ color: 'var(--primary)' }} />
            </div>

            <div className="profile-meta-list">
              <div className="profile-meta-row">
                <span className="profile-meta-key">Account Status</span>
                <span className="profile-status-active">
                  <LuCircleCheck size={13} />
                  Active
                </span>
              </div>
              <div className="profile-meta-row">
                <span className="profile-meta-key">Assigned Role</span>
                <span className="profile-meta-val mono">{user?.role}</span>
              </div>
              <div className="profile-meta-row">
                <span className="profile-meta-key">Sign-In Method</span>
                <span className="profile-meta-val">
                  {user?.authProvider === 'google' ? 'Google (Firebase)' : 'Email & Password'}
                </span>
              </div>
            </div>
          </section>

          <section className="profile-card">
            <div className="profile-card-head">
              <div>
                <h3 className="profile-card-title">Security &amp; Password</h3>
                <p className="profile-card-sub">Update your password anytime.</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ padding: '0.35rem 0.5rem' }}
                onClick={() => setShowPasswords((prev) => !prev)}
                aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
              >
                {showPasswords ? <LuEyeOff size={16} /> : <LuEye size={16} />}
              </button>
            </div>

            {passwordMsg?.type === 'error' && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                {passwordMsg.text}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="profile-pw-stack">
              {user?.authProvider !== 'google' && (
                <div className="form-group">
                  <label htmlFor="profile-current-pw" className="form-label">
                    Current password
                  </label>
                  <input
                    id="profile-current-pw"
                    type={showPasswords ? 'text' : 'password'}
                    className="form-input"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>
              )}

              <div className="form-group">
                <label htmlFor="profile-new-pw" className="form-label">
                  New password
                </label>
                <input
                  id="profile-new-pw"
                  type={showPasswords ? 'text' : 'password'}
                  className="form-input"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="profile-confirm-pw" className="form-label">
                  Confirm new password
                </label>
                <input
                  id="profile-confirm-pw"
                  type={showPasswords ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <p className="profile-pw-hint">Minimum 6 characters required.</p>
              </div>

              <div className="profile-actions" style={{ marginTop: '0.5rem' }}>
                <button type="submit" className="btn btn-secondary" disabled={savingPassword}>
                  {savingPassword ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
