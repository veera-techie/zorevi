import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import { getSafeReturnTo, withReturnTo } from '../../../utils/authNavigation';
import {
  AuthField,
  AuthPasswordField,
  AuthSubmit,
  AuthDivider,
  GoogleDemoButton,
  AuthShell,
} from '../AuthShell';

const customerLoginSlides = [
  { src: '/assets/images/carousel-female-stylist-1.jpg', alt: 'Personal stylist helping a customer pick curated outfits in a boutique' },
  { src: '/assets/images/customer-login-bridal-couture.jpg', alt: 'Vibrant Indian bridal lehenga and embroidered sherwani styling' },
  { src: '/assets/images/designer-aarohi.jpg', alt: 'Traditional pastel embroidered organza saree fashion look' },
  { src: '/assets/images/customer-login-urban-style.jpg', alt: 'Contemporary tailored coat and trouser street fashion look' },
];

export default function CustomerLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const { login, loginWithGoogle, isLoading } = useAuth();
  const { addToast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = getSafeReturnTo(location.search);
  const applicationId = new URLSearchParams(location.search).get('applicationId') || '';
  const continueToApply = new URLSearchParams(location.search).get('continueToApply') === '1';
  const continuePath = applicationId
    ? `/designer/application-status?applicationId=${encodeURIComponent(applicationId)}`
    : continueToApply ? '/designer/apply' : returnTo || '/customer';

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!identifier.trim()) nextErrors.identifier = 'Please enter your username or email address.';

    if (!password) {
      nextErrors.password = 'Please enter your password.';
    }

    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length) return;

    try {
      let result = { success: false, error: 'Invalid email or password.' };
      const rolesToTry = applicationId || continueToApply ? ['designer_applicant', 'customer', 'designer'] : ['customer'];
      for (const role of rolesToTry) {
        result = await login(role, identifier.trim(), password);
        if (result.success) break;
      }
      if (!result.success) {
        setSubmitError(result.error || 'Sign-in could not be completed.');
        return;
      }
      addToast('Welcome back to Zorevi! Successfully signed in.', 'success');
      if (continueToApply && !applicationId) {
        try {
          const { data } = await apiClient.get('/auth/designer-applications/mine');
          navigate(`/designer/application-status?applicationId=${encodeURIComponent(data.applicationId)}`);
          return;
        } catch {
          // A verified account without a submitted application should continue the application form.
        }
      }
      navigate(continuePath);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Sign-in could not be completed.');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const result = await loginWithGoogle('customer', { returnTo });
      if (result.success && !result.redirecting) {
        addToast('Welcome back to Zorevi! Signed in with Google.', 'success');
        navigate(continuePath);
      } else if (!result.success) {
        setSubmitError(result.error || 'Google sign-in is not configured yet.');
      }
    } catch (error) {
      addToast('Google sign-in could not be completed.', 'error');
    }
  };

  return (
    <AuthShell
      images={customerLoginSlides}
      imagePosition="top"
      description="Discover talented personal stylists and create your perfect look."
    >
      <header className="zorevi-auth-form-header">
        <h2 className="zorevi-auth-form-title">{applicationId ? 'Sign in to link your application' : continueToApply ? 'Sign in to continue your designer application' : 'Welcome Back!'}</h2>
        <p className="zorevi-auth-form-sub">{applicationId
          ? 'Use the verified email address from your designer application.'
          : continueToApply ? 'Use the verified email account you want linked to your application.'
          : 'Sign in to continue your Zorevi experience.'}</p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        {/* Email or Gmail */}
        <AuthField
          id="customer-identifier"
          label="Username or email address"
          icon={Mail}
          type="text"
          autoComplete="username"
          inputMode="text"
          placeholder="Username or email"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          error={errors.identifier}
          required
        />

        {/* Password */}
        <AuthPasswordField
          id="customer-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((visible) => !visible)}
          error={errors.password}
          required
        />

        <div className="zorevi-auth-row-between">
          <label className="zorevi-auth-checkbox-label">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <Link to="/customer/forgot-password" className="zorevi-auth-link">
            Forgot password?
          </Link>
        </div>

        {submitError && <p className="zorevi-auth-error" role="alert">{submitError}</p>}
        {continueToApply && /verify your email/i.test(submitError) && (
          <p className="zorevi-auth-note"> <Link to={`/customer/verify?email=${encodeURIComponent(identifier.trim())}&continueToApply=1`} className="zorevi-auth-link">Verify your email and continue</Link></p>
        )}

        <AuthSubmit loading={isLoading}>Sign In</AuthSubmit>
      </form>

      <AuthDivider />

      {/* Optional Gmail signin */}
      <GoogleDemoButton action="sign in" onClick={handleGoogleLogin} />

      <p className="zorevi-auth-footer-prompt">
        {continueToApply && !applicationId ? 'New designer applicant? ' : 'New to Zorevi? '}
        <Link to={applicationId
          ? `/designer/register?applicationId=${encodeURIComponent(applicationId)}`
          : continueToApply
            ? '/designer/apply'
            : withReturnTo('/customer/register', returnTo)} className="zorevi-auth-link">
          {applicationId ? 'Create an account for your designer application' : continueToApply ? 'Start your application' : 'Create a customer account'}
        </Link>
      </p>

      <div className="zorevi-auth-designer-cta">
        Designer?{' '}
        <Link to="/designer/apply" className="zorevi-auth-link">
          Apply to join Zorevi →
        </Link>
      </div>

      <nav className="zorevi-auth-legal" aria-label="Legal and support">
        <Link to="/terms">Terms &amp; Conditions</Link>
        <span aria-hidden="true">|</span>
        <Link to="/privacy">Privacy Policy</Link>
        <span aria-hidden="true">|</span>
        <Link to="/help">Help &amp; Support</Link>
      </nav>
    </AuthShell>
  );
}
