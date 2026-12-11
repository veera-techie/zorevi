import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, User } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useApp } from '../../../context/AppContext';
import { getSafeReturnTo } from '../../../utils/authNavigation';
import {
  AuthField,
  AuthPasswordField,
  AuthSubmit,
  AuthDivider,
  GoogleDemoButton,
  AuthShell,
} from '../AuthShell';

const emailIsValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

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
<<<<<<< HEAD
      if (!agreed) {
        setErrors((current) => ({ ...current, terms: 'Please accept the Terms & Conditions and Privacy Policy.' }));
        return;
      }
      const result = await loginWithGoogle('customer', { termsAccepted: true, returnTo });
=======
      const result = await loginWithGoogle('customer');
>>>>>>> ffceb4bd1739d8b57a66f9b50fba3975681d2616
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
    <AuthShell image="/images/family-shopping-fashion.jpg">
      <header className="zorevi-auth-form-header">
        <h2 className="zorevi-auth-form-title">Create Your Zorevi Account</h2>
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
          error={errors.confirmPassword}
          required
        />

        {/* Terms agreement */}
        <div className="zorevi-auth-field" style={{ marginTop: '16px' }}>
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

        <AuthSubmit loading={loading}>Create Account</AuthSubmit>
      </form>

      <AuthDivider />

      {/* Optional Gmail signup */}
      <GoogleDemoButton action="sign up" onClick={handleGoogleSignup} />

      <p className="zorevi-auth-footer-prompt">
        Already have an account? <Link to="/customer/login" className="zorevi-auth-link">Sign in</Link>
      </p>
    </AuthShell>
  );
}
