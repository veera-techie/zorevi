import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, Heart, LogIn, Sparkles, User, Users } from 'lucide-react';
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
import './CustomerAuth.css';

const customerLoginSlides = [
  {
    src: '/assets/images/customer-login-family-lavender.jpg',
    alt: 'Stylish family enjoying a curated personal shopping session in a boutique mall',
  },
];

function HangerIcon({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 7a2.2 2.2 0 1 0-2.2-2.2" />
      <path d="M12 7v2.1" />
      <path d="M12 9.1 3.4 15.1A1.6 1.6 0 0 0 4.3 18h15.4a1.6 1.6 0 0 0 .9-2.9L12 9.1Z" />
    </svg>
  );
}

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
  const pageRef = useRef(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frameId = 0;
    const resetParallax = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      page.style.setProperty('--customer-hero-x', '0px');
      page.style.setProperty('--customer-hero-y', '0px');
      page.style.setProperty('--customer-decor-x', '0px');
      page.style.setProperty('--customer-decor-y', '0px');
    };
    const handlePointerMove = (event) => {
      if (event.pointerType === 'touch' || window.innerWidth < 1024) {
        resetParallax();
        return;
      }
      const bounds = page.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        page.style.setProperty('--customer-hero-x', `${x * 5}px`);
        page.style.setProperty('--customer-hero-y', `${y * 4}px`);
        page.style.setProperty('--customer-decor-x', `${x * -4}px`);
        page.style.setProperty('--customer-decor-y', `${y * -3}px`);
        frameId = 0;
      });
    };

    page.addEventListener('pointermove', handlePointerMove, { passive: true });
    page.addEventListener('pointerleave', resetParallax);
    return () => {
      page.removeEventListener('pointermove', handlePointerMove);
      page.removeEventListener('pointerleave', resetParallax);
      resetParallax();
    };
  }, []);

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
      pageRef={pageRef}
      className="zorevi-customer-auth zorevi-customer-login zorevi-customer-flow"
      images={customerLoginSlides}
      imageAlt="A stylish family enjoying a curated Zorevi shopping experience"
      imagePosition="afterCopy"
      eyebrow=""
      tagline="Your style journey"
      title={
        <>
          Find Your{' '}
          <br />
          Style.{' '}
          <span className="zorevi-login-headline-accent">Feel Your Best.</span>
        </>
      }
      description="Discover trusted personal stylists, curate every occasion, and make shopping feel effortlessly yours."
      visualDecorations={
        <>
          <span className="zorevi-customer-float zorevi-customer-float--hanger">
            <HangerIcon size={24} />
          </span>
          <span className="zorevi-customer-float zorevi-customer-float--heart">
            <Heart size={22} />
          </span>
        </>
      }
      features={[
        { icon: Sparkles, label: 'Personal Styling' },
        { icon: CalendarDays, label: 'Easy Bookings' },
        { icon: Heart, label: 'Your Perfect Look' },
      ]}
      motto={null}
    >
      <header className="zorevi-auth-form-header">
        <div className="zorevi-auth-badge"><Users size={13} aria-hidden="true" /> CUSTOMER STUDIO</div>
        <h2 className="zorevi-auth-form-title">{applicationId ? 'Sign in to link your application' : continueToApply ? 'Sign in to continue your stylist application' : 'Welcome Back!'}</h2>
        <p className="zorevi-auth-form-sub">{applicationId
          ? 'Use the verified email address from your stylist application.'
          : continueToApply ? 'Use the verified email account you want linked to your application.'
          : 'Sign in to continue your Zorevi experience.'}</p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        {/* Username or email address */}
        <AuthField
          id="customer-identifier"
          label="Username or email address"
          icon={User}
          type="text"
          autoComplete="username"
          inputMode="text"
          placeholder="Enter username or email address"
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
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((visible) => !visible)}
          useEyeIcon={true}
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

        <AuthSubmit loading={isLoading}>
          <LogIn size={17} aria-hidden="true" />
          <span>Sign In</span>
        </AuthSubmit>
      </form>

      <AuthDivider />

      {/* Optional Gmail signin */}
      <GoogleDemoButton action="sign in" onClick={handleGoogleLogin} />

      <p className="zorevi-auth-footer-prompt">
        {continueToApply && !applicationId ? 'New stylist applicant? ' : 'New to Zorevi? '}
        <Link to={applicationId
          ? `/designer/register?applicationId=${encodeURIComponent(applicationId)}`
          : continueToApply
            ? '/designer/apply'
            : withReturnTo('/customer/register', returnTo)} className="zorevi-auth-link">
          {applicationId ? 'Create an account for your application' : continueToApply ? 'Start your application' : 'Create an account'}
        </Link>
      </p>

      <Link to="/designer/apply" className="zorevi-auth-designer-cta zorevi-auth-stylist-cta">
        <Sparkles size={15} aria-hidden="true" />
        <span>Personal Stylist? Join Zorevi →</span>
      </Link>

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
