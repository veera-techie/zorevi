import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarDays, Diamond, Mail, Shirt, ShoppingBag, Sparkles, UsersRound } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
import apiClient from '../../../services/apiClient';
import {
  AuthField,
  AuthPasswordField,
  AuthSubmit,
  AuthDivider,
  GoogleDemoButton,
  AuthShell,
} from '../AuthShell';
import './DesignerLogin.css';

export default function DesignerLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const { login, loginWithGoogle, isLoading } = useAuth();
  const { addToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const continueToApply = searchParams.get('continueToApply') === '1';
  const pageRef = useRef(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frameId = 0;
    let pointerX = 0;
    let pointerY = 0;
    const resetParallax = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      page.style.setProperty('--hero-parallax-x', '0px');
      page.style.setProperty('--hero-parallax-y', '0px');
      page.style.setProperty('--decor-parallax-x', '0px');
      page.style.setProperty('--decor-parallax-y', '0px');
    };
    const handlePointerMove = (event) => {
      if (event.pointerType === 'touch' || window.innerWidth < 1024) {
        resetParallax();
        return;
      }

      const bounds = page.getBoundingClientRect();
      pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      if (frameId) return;
      frameId = requestAnimationFrame(() => {
        page.style.setProperty('--hero-parallax-x', `${pointerX * 5}px`);
        page.style.setProperty('--hero-parallax-y', `${pointerY * 4}px`);
        page.style.setProperty('--decor-parallax-x', `${pointerX * -4}px`);
        page.style.setProperty('--decor-parallax-y', `${pointerY * -3}px`);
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

    if (!email.trim()) nextErrors.email = 'Please enter your registered email.';

    if (!password) {
      nextErrors.password = 'Please enter your password.';
    }

    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length) return;

    try {
      let res = { success: false, error: 'Invalid designer credentials.' };
      let activeRole = '';
      for (const role of ['designer', 'designer_applicant', 'customer']) {
        res = await login(role, email.trim(), password);
        if (res.success) {
          activeRole = role;
          break;
        }
      }
      if (res.success && activeRole === 'designer') {
        addToast('Welcome back to your Personal Stylist Studio!', 'success');
        navigate('/designer');
      } else if (res.success && continueToApply) {
        addToast('Signed in! Continue your stylist application below.', 'success');
        navigate('/designer/apply');
      } else if (res.success) {
        try {
          const { data } = await apiClient.get('/auth/designer-applications/mine');
          addToast('Your application is awaiting admin review.', 'success');
          navigate(`/designer/application-status?applicationId=${encodeURIComponent(data.applicationId)}`);
        } catch {
          addToast('Your designer account is ready. Continue your application.', 'success');
          navigate('/designer/apply');
        }
      } else {
        setSubmitError(res.error || 'Invalid designer credentials.');
        addToast(res.error || 'Invalid designer credentials', 'error');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-in could not be completed.';
      setSubmitError(message);
      addToast(message, 'error');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const res = await loginWithGoogle('designer', {
        returnTo: continueToApply ? '/designer/apply' : '/designer',
      });
      if (res.success && !res.redirecting) {
        addToast('Welcome back to your Personal Stylist Studio! Signed in with Google.', 'success');
        navigate('/designer');
      } else if (!res.success) {
        setSubmitError(res.error || 'Google sign-in is not configured yet.');
      }
    } catch (error) {
      addToast('Google sign-in could not be completed.', 'error');
    }
  };

  return (
    <AuthShell
      pageRef={pageRef}
      className="zorevi-designer-login"
      image="/images/Stylish%20login.png"
      imageAlt="Fashion styling in the Zorevi Personal Stylist Studio"
      eyebrow=""
      tagline="Your Creative Studio"
      title={
        <>
          Your Style.
          <br />
          Your Story.
          <br />
          <span>Your Creative Studio.</span>
        </>
      }
      description="Design • Showcase • Inspire"
      heroDecorations={
        <>
          <span className="zorevi-studio-float zorevi-studio-float--hanger"><Shirt size={29} /></span>
          <span className="zorevi-studio-float zorevi-studio-float--dress"><Shirt size={27} /></span>
          <span className="zorevi-studio-float zorevi-studio-float--diamond"><Diamond size={24} /></span>
          <span className="zorevi-studio-float zorevi-studio-float--bag"><ShoppingBag size={25} /></span>
          <span className="zorevi-studio-float zorevi-studio-float--sparkle"><Sparkles size={20} /></span>
        </>
      }
      features={[
        { icon: CalendarDays, label: 'Upcoming Styling Sessions' },
        { icon: UsersRound, label: 'Client Connections' },
        { icon: Diamond, label: 'Creative Portfolio' },
      ]}
      motto={
        <>
          Unleash Your Creativity with Zorevi <span>♡</span>
        </>
      }
    >
      <header className="zorevi-auth-form-header">
        <div className="zorevi-auth-badge">
          <Sparkles size={13} /> PERSONAL STYLIST STUDIO
        </div>
        <h2 className="zorevi-auth-form-title">Welcome Back! ✨</h2>
        <p className="zorevi-auth-form-sub">Your styling journey continues here.</p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        <AuthField
          id="designer-email"
          label="Email Address"
          icon={Mail}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="Enter your registered email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
          required
        />

        <AuthPasswordField
          id="designer-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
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
            <span>Keep me logged in</span>
          </label>
          <Link to="/designer/forgot-password" className="zorevi-auth-link">
            Forgot password?
          </Link>
        </div>

        {submitError && <p className="zorevi-auth-error" role="alert">{submitError}</p>}

        <AuthSubmit loading={isLoading}>Sign In to Your Studio →</AuthSubmit>
      </form>

      <AuthDivider />

      <GoogleDemoButton action="sign in" onClick={handleGoogleLogin} />

      <p className="zorevi-auth-footer-prompt">
        New to Zorevi?{' '}
        <Link to="/designer/apply" className="zorevi-auth-link">
          Become a Partner →
        </Link>
      </p>

      <div className="zorevi-auth-status-cta">
        <Link to="/designer/application-status" className="zorevi-auth-status-link">
          Track Application Status
        </Link>
      </div>

      <div className="zorevi-auth-designer-cta">
        <Link to="/customer/login" className="zorevi-auth-customer-link">
          Customer Login →
        </Link>
      </div>

      <nav className="zorevi-auth-legal" aria-label="Legal and support">
        <Link to="/terms">Terms &amp; Conditions</Link>
        <span aria-hidden="true">·</span>
        <Link to="/privacy">Privacy Policy</Link>
        <span aria-hidden="true">·</span>
        <Link to="/help">Help &amp; Support</Link>
      </nav>
    </AuthShell>
  );
}
