import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { getSafeReturnTo } from '../../../utils/authNavigation';
import { AuthShell } from '../AuthShell';

export default function OAuthCallback() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const failed = params.has('error') || (!isLoading && !user);

  useEffect(() => {
    if (isLoading || failed) return;
    if (!user) return;
    const returnTo = getSafeReturnTo(`?${params.toString()}`);
    const destination = returnTo || (user.role === 'admin' ? '/admin' : user.role === 'designer' ? '/designer' : '/customer');
    navigate(destination, { replace: true });
  }, [failed, isLoading, navigate, user]);

  return (
    <AuthShell>
      <header className="zorevi-auth-form-header">
        <h2 className="zorevi-auth-form-title">{failed ? 'Google sign-in could not be completed' : 'Completing sign-in'}</h2>
        <p className="zorevi-auth-form-sub">
          {failed ? 'Your account was not changed. Sign in with your email, or try Google again.' : user ? 'Taking you to your Zorevi account…' : 'Checking your secure account session…'}
        </p>
      </header>
      {failed && <p className="zorevi-auth-error" role="alert">Google sign-in failed or this account is not approved for that role.</p>}
      {failed && <p className="zorevi-auth-footer-prompt"><Link className="zorevi-auth-link" to="/customer/login">Back to sign in</Link></p>}
    </AuthShell>
  );
}
