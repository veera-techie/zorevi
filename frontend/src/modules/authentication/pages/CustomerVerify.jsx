import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { getSafeReturnTo } from '../../../utils/authNavigation';
import { AuthField, AuthSubmit, AuthShell } from '../AuthShell';

export default function CustomerVerify() {
  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const assignedUsername = query.get('username');
  const [email, setEmail] = useState(query.get('email') || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const { verifyEmail, resendEmailVerification } = useAuth();
  const navigate = useNavigate();
  const returnTo = getSafeReturnTo(location.search);
  const applicationId = query.get('applicationId') || '';
  const continueToApply = query.get('continueToApply') === '1';
  const continuePath = applicationId
    ? `/designer/application-status?applicationId=${encodeURIComponent(applicationId)}`
    : continueToApply ? '/designer/apply' : returnTo || '/customer';

  const handleVerify = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await verifyEmail(email.trim(), code.trim());
      setVerified(true);
    } catch (requestError) {
      setError(requestError.message || 'Could not verify this code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const result = await resendEmailVerification(email.trim());
      setNotice(result.data.message);
    } catch (requestError) {
      setError(requestError.message || 'Could not send a new code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="zorevi-auth-progress">{applicationId || continueToApply ? 'Designer application · Email verification' : 'Create your account · 2 of 2'}</div>
      <header className="zorevi-auth-form-header">
        <div className="zorevi-auth-progress" aria-hidden="true"><ShieldCheck size={16} /></div>
        <h2 className="zorevi-auth-form-title">{verified ? 'Email verified' : 'Verify your email'}</h2>
        <p className="zorevi-auth-form-sub">
          {verified
            ? applicationId ? 'Your email is verified. Continue to link your application.' : continueToApply ? 'Your email is verified. Continue your designer application.' : 'Your account is ready.'
            : `Enter the 6-digit code sent to ${email || 'your email address'}.`}
        </p>
      </header>

      {assignedUsername && <p className="zorevi-auth-note" role="status">Your username is <strong>{assignedUsername}</strong>. Use it or your email address to sign in.</p>}

      {verified ? (
        <button type="button" className="zorevi-auth-submit" onClick={() => navigate(continuePath)}>
          {applicationId ? 'Continue to link your application' : 'Continue to Zorevi'}
        </button>
      ) : (
        <form onSubmit={handleVerify} noValidate>
          {!query.get('email') && <AuthField id="verify-email" label="Email address" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />}
          <AuthField
            id="verification-code"
            label="6-digit verification code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            error={error}
            required
          />
          {notice && <p className="zorevi-auth-note" role="status">{notice}</p>}
          <AuthSubmit loading={loading}>Verify and continue</AuthSubmit>
          <p className="zorevi-auth-footer-prompt">
            Didn’t receive a code? <button type="button" className="zorevi-auth-link" onClick={handleResend} disabled={loading}>Resend code</button>
          </p>
        </form>
      )}
      <p className="zorevi-auth-footer-prompt"><Link to={applicationId
        ? `/designer/register?applicationId=${encodeURIComponent(applicationId)}`
        : continueToApply ? '/designer/apply' : '/customer/register'} className="zorevi-auth-link">Back to registration</Link></p>
    </AuthShell>
  );
}
