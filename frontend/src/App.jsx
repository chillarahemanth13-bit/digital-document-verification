import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute, { ROLE_DASHBOARD_PATH } from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';
import ForgotPasswordPage from './features/auth/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import SignInPage from './features/auth/SignInPage';
import SignUpPage from './features/auth/SignUpPage';
import AdminDashboard from './features/admin/AdminDashboard';
import ApproverDashboard from './features/approver/ApproverDashboard';
import ReviewerDashboard from './features/reviewer/ReviewerDashboard';
import UserDashboard from './features/user/UserDashboard';
import VerifyDocumentPage from './features/verify/VerifyDocumentPage';

function WithNavbar({ children }) {
  return (
    <>
      <Navbar />
      {children}
    </>
  );
}

function RoleDashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="container" style={{ paddingBlock: '3rem' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading workspace...</p>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_DASHBOARD_PATH[user.role] || '/dashboard/user'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<SignInPage />} />
      <Route path="/register" element={<SignUpPage />} />
      <Route
        path="/forgot-password"
        element={
          <WithNavbar>
            <ForgotPasswordPage />
          </WithNavbar>
        }
      />
      <Route path="/reset-password/*" element={<Navigate to="/forgot-password" replace />} />
      <Route
        path="/verify"
        element={
          <WithNavbar>
            <VerifyDocumentPage />
          </WithNavbar>
        }
      />
      <Route
        path="/verify/:token"
        element={
          <WithNavbar>
            <VerifyDocumentPage />
          </WithNavbar>
        }
      />

      {/* Smart role redirect */}
      <Route path="/dashboard" element={<RoleDashboardRedirect />} />

      {/* Separate Role-Based Dashboards */}
      <Route
        path="/dashboard/user"
        element={
          <ProtectedRoute allowedRoles={['user']}>
            <UserDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/reviewer"
        element={
          <ProtectedRoute allowedRoles={['reviewer']}>
            <ReviewerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/approver"
        element={
          <ProtectedRoute allowedRoles={['approver']}>
            <ApproverDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
