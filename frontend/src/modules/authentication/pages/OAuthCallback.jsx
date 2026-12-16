import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { getSafeReturnTo } from '../../../utils/authNavigation';
import { AuthShell } from '../AuthShell';

export default function OAuthCallback() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const errorCode = params.get('error');
  const oauthError = params.get('oauthError');
  const role = ['customer', 'designer', 'personal_stylist', 'admin'].includes(params.get('role')) ? params.get('role') : 'customer';
  const failed = Boolean(errorCode) || (!isLoading && !user);
  const accountErrorMessage = {
    account_exists: 'This email is already registered. Sign in with your existing username and password.',
    email_verification_required: 'An account with this email already exists. Verify your email before signing in with Google.',
    role_mismatch: 'An account with this email is registered for a different role. Sign in using that account type.',
    account_unavailable: 'This account cannot sign in right now. Contact support for help.',
    google_signin_failed: 'Google sign-in failed. Please try again or sign in with your email.',
  }[errorCode] || 'Google sign-in failed or this account is not approved for that role.';
  const providerErrorMessage = {
    access_denied: 'Google sign-in was cancelled or not authorized. Try again and approve the sign-in request.',
    invalid_client: 'Google rejected the OAuth client configuration. Check the client credentials and authorized redirect URI.',
    invalid_grant: 'Google rejected the sign-in response. Try again; if it persists, check the callback URL and server time.',
    invalid_state: 'The Google sign-in session expired. Start sign-in again.',
    authorization_request_not_found: 'The Google sign-in session expired. Start sign-in again.',
    server_error: 'Google could not complete sign-in right now. Try again shortly.',
    temporarily_unavailable: 'Google sign-in is temporarily unavailable. Try again shortly.',
  }[oauthError];
  const errorMessage = oauthError ? providerErrorMessage || 'Google could not complete sign-in. Please try again.' : accountErrorMessage;
  const failureMessage = {
    account_exists: 'Use the username and password you registered with to sign in.',
    email_verification_required: 'Verify your existing account email, then try Google sign-in again.',
    role_mismatch: 'Use the sign-in page for the account type you registered with.',
    account_unavailable: 'Your account was not changed. Contact support or try again later.',
  }[errorCode] || 'Your account was not changed. Sign in with your email, or try Google again.';

  useEffect(() => {
    if (isLoading || failed) return;
    if (!user) return;
    const returnTo = getSafeReturnTo(`?${params.toString()}`);
    const destination = returnTo || (user.role === 'admin' ? '/admin' : user.role === 'designer' ? '/personal-stylist' : '/customer');
    navigate(destination, { replace: true });
  }, [failed, isLoading, navigate, user]);

  return (
    <AuthShell
      image="/images/customer-login-family.png"
      imageAlt="Stylish Indian family shopping together with Zorevi"
    >
      <header className="zorevi-auth-form-header">
        <h2 className="zorevi-auth-form-title">{failed ? 'Google sign-in could not be completed' : 'Completing sign-in'}</h2>
        <p className="zorevi-auth-form-sub">
          {failed ? failureMessage : user ? 'Taking you to your Zorevi account…' : 'Checking your secure account session…'}
        </p>
      </header>
      {failed && <p className="zorevi-auth-error" role="alert">{errorMessage}</p>}
      {failed && (
        <p className="zorevi-auth-footer-prompt">
          <Link className="zorevi-auth-submit" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} to={`/${role}/login`}>
            Back to sign in
          </Link>
        </p>
      )}
    </AuthShell>
  );
}
