import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterUserPage from './pages/auth/RegisterUserPage';
import RegisterDriverPage from './pages/auth/RegisterDriverPage';

import UserDashboard from './pages/user/UserDashboard';
import BookRidePage from './pages/user/BookRidePage';
import UserRideHistoryPage from './pages/user/UserRideHistoryPage';
import UserBookingsPage from './pages/user/UserBookingsPage';
import UserProfilePage from './pages/user/UserProfilePage';

import DriverDashboard from './pages/driver/DriverDashboard';
import DriverRideHistoryPage from './pages/driver/DriverRideHistoryPage';
import DriverProfilePage from './pages/driver/DriverProfilePage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminDriversPage from './pages/admin/AdminDriversPage';
import AdminRidesPage from './pages/admin/AdminRidesPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public pages */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterUserPage />} />
              <Route path="/register/driver" element={<RegisterDriverPage />} />
            </Route>

            {/* Passenger (USER) routes */}
            <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/user/dashboard" element={<UserDashboard />} />
                <Route path="/user/book" element={<BookRidePage />} />
                <Route path="/user/rides" element={<UserRideHistoryPage />} />
                <Route path="/user/bookings" element={<UserBookingsPage />} />
                <Route path="/user/profile" element={<UserProfilePage />} />
                <Route path="/user" element={<Navigate to="/user/dashboard" replace />} />
              </Route>
            </Route>

            {/* Driver routes */}
            <Route element={<ProtectedRoute allowedRoles={['DRIVER']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/driver/dashboard" element={<DriverDashboard />} />
                <Route path="/driver/rides" element={<DriverRideHistoryPage />} />
                <Route path="/driver/profile" element={<DriverProfilePage />} />
                <Route path="/driver" element={<Navigate to="/driver/dashboard" replace />} />
              </Route>
            </Route>

            {/* Admin routes */}
            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/drivers" element={<AdminDriversPage />} />
                <Route path="/admin/rides" element={<AdminRidesPage />} />
                <Route path="/admin/bookings" element={<AdminBookingsPage />} />
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              </Route>
            </Route>

            {/* 404 */}
            <Route element={<PublicLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
