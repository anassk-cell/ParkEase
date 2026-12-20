import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ParkingExplorerPage from './pages/ParkingExplorerPage';
import UserDashboard from './pages/UserDashboard';
import SmartParkingMapPage from './pages/SmartParkingMapPage';
import BlockPlanningPage from './pages/BlockPlanningPage';
import EtaPredictionPage from './pages/EtaPredictionPage';
import OperatorDashboard from './pages/OperatorDashboard';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/explorer" element={<ParkingExplorerPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['user', 'operator', 'admin']}>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/parking-map"
              element={
                <ProtectedRoute allowedRoles={['user', 'operator', 'admin']}>
                  <SmartParkingMapPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/block-planning"
              element={
                <ProtectedRoute allowedRoles={['user', 'operator', 'admin']}>
                  <BlockPlanningPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/eta-prediction"
              element={
                <ProtectedRoute allowedRoles={['user', 'operator', 'admin']}>
                  <EtaPredictionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/operator"
              element={
                <ProtectedRoute allowedRoles={['operator', 'admin']}>
                  <OperatorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
