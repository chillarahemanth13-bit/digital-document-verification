import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ROLE_DASHBOARD_PATH = {
  user: '/dashboard/user',
  reviewer: '/dashboard/reviewer',
  approver: '/dashboard/approver',
  admin: '/dashboard/admin',
};

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container" style={{ paddingBlock: '3rem' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Checking session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const homePath = ROLE_DASHBOARD_PATH[user.role] || '/dashboard/user';
    return <Navigate to={homePath} replace />;
  }

  return children;
}
