import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardPage from './pages/DashboardPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LandingPage from './pages/LandingPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';

function WithNavbar({ children }) {
  return (
    <>
      <Navbar />
      {children}
    </>
  );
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
      <Route
        path="/reset-password/:token"
        element={
          <WithNavbar>
            <ResetPasswordPage />
          </WithNavbar>
        }
      />
      <Route
        path="/dashboard"
        element={
          <WithNavbar>
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          </WithNavbar>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
