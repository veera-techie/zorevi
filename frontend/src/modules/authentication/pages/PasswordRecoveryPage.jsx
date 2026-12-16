import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { AuthField, AuthPasswordField, AuthSubmit, AuthShell } from '../AuthShell';

const configs = {
  customer: { title: 'Reset your password', back: '/customer/login', backLabel: 'Back to sign in' },
  designer: { title: 'Personal Stylist password recovery', back: '/personal-stylist/login', backLabel: 'Back to studio sign in' },
  admin: { title: 'Admin password recovery', back: '/admin/login', backLabel: 'Back to Admin Console' },
};

export default function PasswordRecoveryPage({ role }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState('request');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const config = configs[role];
  const { requestPasswordReset, confirmPasswordReset } = useAuth();

  const handleRequest = async (event) => {
    event.preventDefault();
    setError('');
    if (!event.currentTarget.checkValidity()) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(email.trim());
      setStep('confirm');
    } catch (requestError) {
      setError(requestError.message || 'Could not request a reset code.');
    } finally { setLoading(false); }
  };

  const handleConfirm = async (event) => {
    event.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit recovery code sent to your email.');
      return;
    }
    if (password.length < 8 || password.length > 72 || new TextEncoder().encode(password).length > 72
      || !/[A-Z]/.test(password) || !/[a-z]/.test(password)
      || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
      setError('Use 8-72 characters with uppercase, lowercase, a number, and a special character.');
      return;
    }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await confirmPasswordReset(email.trim(), code.trim(), password);
      setStep('done');
    } catch (requestError) {
      setError(requestError.message || 'Could not update your password.');
    } finally { setLoading(false); }
  };

  return (
    <AuthShell>
      <Link to={config.back} className="zorevi-auth-link">← {config.backLabel}</Link>
      <header className="zorevi-auth-form-header" style={{ marginTop: 22 }}>
        <h2 className="zorevi-auth-form-title">{step === 'done' ? 'Password updated' : config.title}</h2>
        <p className="zorevi-auth-form-sub">
          {step === 'request' && 'Enter the email address associated with your account.'}
          {step === 'confirm' && 'If that account exists, a recovery code was sent. Enter it with your new password.'}
          {step === 'done' && 'Your password has been updated. You can sign in now.'}
        </p>
      </header>
      {step === 'done' ? (
        <Link to={config.back} className="zorevi-auth-submit">Return to sign in</Link>
      ) : step === 'request' ? (
        <form onSubmit={handleRequest} noValidate>
          <AuthField id={`${role}-recovery-email`} label="Account email" icon={Mail} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} error={error} required />
          <AuthSubmit loading={loading}>Send recovery code</AuthSubmit>
        </form>
      ) : (
        <form onSubmit={handleConfirm} noValidate>
          <AuthField id="reset-code" label="6-digit recovery code" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} error={error} required />
          <AuthPasswordField
            id="new-password"
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            showPassword={showPassword}
            onTogglePassword={() => setShowPassword((visible) => !visible)}
            required
          />
          <AuthPasswordField
            id="confirm-new-password"
            label="Confirm new password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            showPassword={showConfirmPassword}
            onTogglePassword={() => setShowConfirmPassword((visible) => !visible)}
            required
          />
          <AuthSubmit loading={loading}>Update password</AuthSubmit>
        </form>
      )}
    </AuthShell>
  );
}
