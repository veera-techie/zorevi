import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const LOGIN_PATHS = { customer: '/customer/login', designer: '/designer/login', admin: '/admin/login' };

export default function RequireRole({ role, children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <main className="zorevi-auth-loading" role="status">Loading your secure session…</main>;
  if (!user) return <Navigate to={LOGIN_PATHS[role]} replace />;
  const roles = user.roles || [user.role];
  if (!roles.includes(role)) return <Navigate to={LOGIN_PATHS[role]} replace />;
  return children;
}
