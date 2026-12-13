import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SkeletonCard } from './MotionPrimitives';
import './RequireRole.css';

const LOGIN_PATHS = { customer: '/customer/login', designer: '/designer/login', admin: '/admin/login' };

export default function RequireRole({ role, children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <main className="zorevi-auth-loading" role="status" aria-live="polite">
        <div className="zorevi-auth-loading__shell">
          <div className="zorevi-auth-loading__header">
            <span className="zorevi-auth-loading__brand">
              <span className="zorevi-auth-loading__spinner" aria-hidden="true" />
              <span>Zorevi</span>
            </span>
            <span className="zorevi-auth-loading__status">Loading your secure session…</span>
          </div>
          <div className="zorevi-auth-loading__hero" aria-hidden="true" />
          <div className="zorevi-auth-loading__grid">
            {[0, 1, 2, 3].map((idx) => (
              <SkeletonCard key={idx} height={360} />
            ))}
          </div>
        </div>
      </main>
    );
  }
  if (!user) return <Navigate to={LOGIN_PATHS[role]} replace />;
  const roles = user.roles || [user.role];
  if (!roles.includes(role)) return <Navigate to={LOGIN_PATHS[role]} replace />;
  return children;
}
