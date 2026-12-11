import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { AuthField, AuthPasswordField, AuthSubmit, AuthShell, AuthDivider, GoogleDemoButton } from '../AuthShell';

export default function AdminLogin() {
  const [email, setEmail] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const { login, loginWithGoogle, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Enter the admin username.';
    if (!password) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length) return;

    try {
      const result = await login('admin', email.trim(), password);
      if (!result.success) {
        setSubmitError(result.error || 'Sign-in could not be completed.');
        return;
      }
      navigate('/admin');
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Sign-in could not be completed.');
    }
  };

  return (
    <AuthShell>
      <header className="zorevi-auth-form-header">
        <p className="zorevi-auth-progress">Restricted access</p>
        <h2 className="zorevi-auth-form-title">Admin Console</h2>
        <p className="zorevi-auth-form-sub">Sign in to manage Zorevi platform operations.</p>
      </header>
      <form onSubmit={handleSubmit} noValidate>
        <AuthField
          id="admin-email"
          label="Admin username"
          icon={Mail}
          type="text"
          autoComplete="username"
          placeholder="admin"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <AuthPasswordField
          id="admin-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          showPassword={showPassword}
          onTogglePassword={() => setShowPassword((visible) => !visible)}
          error={errors.password}
        />
        <p className="zorevi-auth-row-between">
          <span>Admin username: admin</span>
          <Link to="/admin/forgot-password" className="zorevi-auth-link">Forgot password?</Link>
        </p>
        {submitError && <p className="zorevi-auth-error" role="alert">{submitError}</p>}
        <AuthSubmit loading={isLoading}>Access console</AuthSubmit>
      </form>
      <AuthDivider />
      <GoogleDemoButton action="sign in" onClick={async () => {
        const result = await loginWithGoogle('admin');
        if (!result.success) setSubmitError(result.error || 'Google sign-in could not be started.');
      }} />
      <p className="zorevi-auth-note">There is no public admin registration. Contact your platform administrator for access.</p>
    </AuthShell>
  );
}
