import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, Heart, Mail, Sparkles, User, UserPlus, Users } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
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

const emailIsValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const customerRegisterSlides = [
  {
    src: '/assets/images/customer-login-family-lavender.jpg',
    alt: 'Stylish family enjoying a personalized Zorevi shopping experience',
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

export default function CustomerRegister() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
  const { addToast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = getSafeReturnTo(location.search);
  const pageRef = useRef(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frameId = 0;
    const reset = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      page.style.setProperty('--customer-hero-x', '0px');
      page.style.setProperty('--customer-hero-y', '0px');
      page.style.setProperty('--customer-decor-x', '0px');
      page.style.setProperty('--customer-decor-y', '0px');
    };
    const move = (event) => {
      if (event.pointerType === 'touch' || window.innerWidth < 1024) return reset();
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
    page.addEventListener('pointermove', move, { passive: true });
    page.addEventListener('pointerleave', reset);
    return () => {
      page.removeEventListener('pointermove', move);
      page.removeEventListener('pointerleave', reset);
      reset();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (fullName.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!emailIsValid(email.trim())) {
      nextErrors.email = 'Please enter a valid Gmail or email address.';
    }
    if (username.trim() && !/^[a-zA-Z0-9._-]{3,40}$/.test(username.trim())) {
      nextErrors.username = 'Use 3–40 letters, numbers, dots, underscores, or hyphens.';
    }
    if (password.length < 8 || password.length > 72 || new TextEncoder().encode(password).length > 72
      || !/[A-Z]/.test(password) || !/[a-z]/.test(password)
      || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      nextErrors.password = 'Use 8-72 characters with uppercase, lowercase, a number, and a special character.';
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!agreed) {
      nextErrors.terms = 'Please accept the Terms & Conditions and Privacy Policy.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      const result = await register('customer', {
        name: fullName.trim(),
        email: email.trim(),
        username: username.trim(),
        password,
        termsAccepted: agreed,
      });

      if (result.success) {
        addToast('Your account was created. Check your email for the verification code.', 'success');
        navigate(`/customer/verify?email=${encodeURIComponent(email.trim())}&username=${encodeURIComponent(result.username || '')}${returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : ''}`);
      } else {
        setErrors({ form: result.error || 'Could not create account.' });
      }
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    try {
      if (!agreed) {
        setErrors((current) => ({ ...current, terms: 'Please accept the Terms & Conditions and Privacy Policy.' }));
        return;
      }
      const result = await loginWithGoogle('customer', { returnTo });
      if (result.success && !result.redirecting) {
        addToast('Welcome to Zorevi! Successfully signed up with Google.', 'success');
        navigate(returnTo || '/customer');
      } else if (!result.success) {
        addToast(result.error || 'Google sign-in is not configured yet.', 'error');
      }
    } catch (error) {
      addToast('Google sign-in is not configured yet. Use email and password.', 'error');
    }
  };

  return (
    <AuthShell
      pageRef={pageRef}
      className="zorevi-customer-auth zorevi-customer-register zorevi-customer-flow"
      images={customerRegisterSlides}
      imageAlt="A stylish family enjoying a personalized Zorevi shopping experience"
      imagePosition="afterCopy"
      eyebrow=""
      tagline="Style starts here"
      title={
        <>
          Create Your{' '}
          <br />
          Style.{' '}
          <span className="zorevi-login-headline-accent">Own Your Story.</span>
        </>
      }
      description="Join Zorevi to discover stylists, plan occasions, and build a wardrobe that feels uniquely yours."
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
        { icon: Sparkles, label: 'Find Your Stylist' },
        { icon: CalendarDays, label: 'Plan Occasions' },
        { icon: Heart, label: 'Save Favourites' },
      ]}
      motto={null}
    >
      <header className="zorevi-auth-form-header">
        <div className="zorevi-auth-badge"><Users size={13} aria-hidden="true" /> CUSTOMER STUDIO</div>
        <h2 className="zorevi-auth-form-title">Create Your Account</h2>
        <p className="zorevi-auth-form-sub">It takes less than a minute to get started.</p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        {/* Full Name */}
        <AuthField
          id="register-name"
          label="Full Name"
          icon={User}
          type="text"
          autoComplete="name"
          placeholder="Enter your full name"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          error={errors.name}
          required
        />

        {/* Gmail / Email */}
        <AuthField
          id="register-email"
          label="Email address or Gmail"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="Enter your Gmail or email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          required
        />

        <AuthField
          id="register-username"
          label="Username (optional)"
          icon={User}
          type="text"
          autoComplete="username"
          placeholder="Leave blank to use the first 5 email characters"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          error={errors.username}
        />

        {/* Password */}
        <AuthPasswordField
          id="register-password"
          label="Password"
          autoComplete="new-password"
          placeholder="Include upper/lowercase, a number, and a symbol"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((visible) => !visible)}
          useEyeIcon={true}
          error={errors.password}
          required
        />

        {/* Confirm Password */}
        <AuthPasswordField
          id="register-confirm-password"
          label="Confirm Password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((visible) => !visible)}
          useEyeIcon={true}
          error={errors.confirmPassword}
          required
        />

        {/* Terms agreement */}
        <div className="zorevi-auth-field zorevi-register-terms">
          <label className="zorevi-auth-checkbox-label">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              aria-invalid={Boolean(errors.terms)}
            />
            <span>
              I agree to the <Link to="/terms" className="zorevi-auth-link">Terms &amp; Conditions</Link> and <Link to="/privacy" className="zorevi-auth-link">Privacy Policy</Link> of Zorevi.
            </span>
          </label>
          {errors.terms && <span className="zorevi-auth-error" role="alert">{errors.terms}</span>}
        </div>

        {errors.form && <p className="zorevi-auth-error" role="alert">{errors.form}</p>}

        <AuthSubmit loading={loading}>
          <UserPlus size={17} aria-hidden="true" />
          <span>Create Account</span>
        </AuthSubmit>
      </form>

      <AuthDivider />

      {/* Optional Gmail signup */}
      <GoogleDemoButton action="sign up" onClick={handleGoogleSignup} />

      <p className="zorevi-auth-footer-prompt">
        Already have an account? <Link to={withReturnTo('/customer/login', returnTo)} className="zorevi-auth-link">Sign in</Link>
      </p>

      <Link to="/personal-stylist/apply" className="zorevi-auth-designer-cta zorevi-auth-stylist-cta">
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
