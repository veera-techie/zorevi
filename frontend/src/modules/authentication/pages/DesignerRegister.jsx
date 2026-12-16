import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, User } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import { AuthField, AuthPasswordField, AuthSubmit, AuthShell } from '../AuthShell';

export default function DesignerRegister() {
  const [searchParams] = useSearchParams();
  const applicationId = searchParams.get('applicationId') || '';
  const [application, setApplication] = useState(null);
  const [loadingApplication, setLoadingApplication] = useState(true);
  const [applicationError, setApplicationError] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [accountExists, setAccountExists] = useState(false);
  const { addToast } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    if (!applicationId) {
      setApplicationError('Open this page from your personal stylist application status link.');
      setLoadingApplication(false);
      return undefined;
    }
    let active = true;
    apiClient.get(`/personal-stylist-applications/${encodeURIComponent(applicationId)}`)
      .then(({ data }) => { if (active) setApplication(data); })
      .catch((error) => { if (active) setApplicationError(error.message || 'Could not load your application.'); })
      .finally(() => { if (active) setLoadingApplication(false); });
    return () => { active = false; };
  }, [applicationId]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!password || password.length < 8 || password.length > 72 || new TextEncoder().encode(password).length > 72
      || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      nextErrors.password = 'Use 8–72 characters with uppercase, lowercase, a number, and a special character.';
    }
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.';
    if (!agreed) nextErrors.terms = 'Please accept the Terms & Conditions and Privacy Policy.';
    setErrors(nextErrors);
    setAccountExists(false);
    if (Object.keys(nextErrors).length || !application) return;

    setLoading(true);
    try {
      const { data } = await apiClient.post(`/auth/personal-stylist-applications/${encodeURIComponent(applicationId)}/register`, {
        password,
        termsAccepted: true,
      });
      addToast('Account created. Verify your email, then link it to this application.', 'success');
      navigate(`/customer/verify?email=${encodeURIComponent(data.email)}&username=${encodeURIComponent(data.username || '')}&applicationId=${encodeURIComponent(applicationId)}`);
    } catch (error) {
      setErrors({ form: error.message || 'Could not create your account.' });
      if (/already exists|already registered|email.*taken/i.test(error.message || '')) setAccountExists(true);
    } finally {
      setLoading(false);
    }
  };

  const verifyHref = `/customer/verify?email=${encodeURIComponent(application?.email || '')}&applicationId=${encodeURIComponent(applicationId)}`;
  const loginHref = `/customer/login?applicationId=${encodeURIComponent(applicationId)}`;

  return (
    <AuthShell image="/images/family-shopping-fashion.jpg">
      <header className="zorevi-auth-form-header">
        <h2 className="zorevi-auth-form-title">Create your personal stylist account</h2>
        <p className="zorevi-auth-form-sub">Create an account with the email on your application. Verify it, then link it before approval.</p>
      </header>

      {loadingApplication && <p className="zorevi-auth-note" role="status">Loading your application…</p>}
      {applicationError && <p className="zorevi-auth-error" role="alert">{applicationError}</p>}
      {application && (
        <>
          <div className="zorevi-auth-field">
            <AuthField id="designer-register-name" label="Full name" icon={User} value={application.fullName || ''} readOnly />
            <AuthField id="designer-register-email" label="Application email" icon={Mail} type="email" value={application.email || ''} readOnly />
          </div>
          <form onSubmit={handleSubmit} noValidate>
            <AuthPasswordField id="designer-register-password" label="Password" autoComplete="new-password"
              placeholder="Include upper/lowercase, a number, and a symbol" value={password}
              onChange={(event) => setPassword(event.target.value)} showPassword={showPassword}
              onTogglePassword={() => setShowPassword((visible) => !visible)} error={errors.password} required />
            <AuthPasswordField id="designer-register-confirm" label="Confirm password" autoComplete="new-password"
              placeholder="Re-enter your password" value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)} showPassword={showPassword}
              onTogglePassword={() => setShowPassword((visible) => !visible)} error={errors.confirmPassword} required />
            <div className="zorevi-auth-field" style={{ marginTop: '16px' }}>
              <label className="zorevi-auth-checkbox-label">
                <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} aria-invalid={Boolean(errors.terms)} />
                <span>I agree to the <Link to="/terms" className="zorevi-auth-link">Terms &amp; Conditions</Link> and <Link to="/privacy" className="zorevi-auth-link">Privacy Policy</Link>.</span>
              </label>
              {errors.terms && <span className="zorevi-auth-error" role="alert">{errors.terms}</span>}
            </div>
            {errors.form && <p className="zorevi-auth-error" role="alert">{errors.form}</p>}
            <AuthSubmit loading={loading}>Create account and verify email</AuthSubmit>
          </form>
          {accountExists && (
            <div className="zorevi-auth-note" role="status">
              <p>An account already uses this email.</p>
              <Link to={loginHref} className="zorevi-auth-link">Sign in to link your application</Link>
              <span> · </span>
              <Link to={verifyHref} className="zorevi-auth-link">Verify an existing account</Link>
            </div>
          )}
          <p className="zorevi-auth-footer-prompt">Already have an account? <Link to={loginHref} className="zorevi-auth-link">Sign in</Link></p>
        </>
      )}
      <p className="zorevi-auth-footer-prompt"><Link to={`/personal-stylist/application-status?applicationId=${encodeURIComponent(applicationId)}`} className="zorevi-auth-link">Back to application status</Link></p>
    </AuthShell>
  );
}
