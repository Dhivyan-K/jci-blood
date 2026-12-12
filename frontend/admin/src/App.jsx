import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AdminAuthProvider, useAdminAuth } from './context/AdminContext.jsx';
import { AdminLayout } from './components/AdminLayout.jsx';

const LoginPage = lazy(() => import('./pages/Login.jsx').then((module) => ({ default: module.LoginPage })));
const DashboardPage = lazy(() => import('./pages/Workspace.jsx').then((module) => ({ default: module.DashboardPage })));
const UsersPage = lazy(() => import('./pages/Workspace.jsx').then((module) => ({ default: module.UsersPage })));
const DonorsPage = lazy(() => import('./pages/Workspace.jsx').then((module) => ({ default: module.DonorsPage })));
const RequestsPage = lazy(() => import('./pages/Workspace.jsx').then((module) => ({ default: module.RequestsPage })));
const FindDonorsPage = lazy(() => import('./pages/Workspace.jsx').then((module) => ({ default: module.FindDonorsPage })));
const NotificationsPage = lazy(() => import('./pages/Workspace.jsx').then((module) => ({ default: module.NotificationsPage })));
const SettingsPage = lazy(() => import('./pages/Workspace.jsx').then((module) => ({ default: module.SettingsPage })));

function ProtectedRoute({ children }) {
  const { admin, loading } = useAdminAuth();
  const location = useLocation();
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-semibold text-muted">Checking administrator session…</div>;
  return admin ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

function LoginRoute() {
  const { admin, loading } = useAdminAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-semibold text-muted">Loading…</div>;
  return admin ? <Navigate to="/" replace /> : <LoginPage />;
}

function AppRoutes() {
  return <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-semibold text-muted">Loading admin workspace…</div>}>
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="donors" element={<DonorsPage />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/:requestId/find-donors" element={<FindDonorsPage />} />
        <Route path="requests/:requestId" element={<RequestsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>;
}

export default function App() {
  return <AdminAuthProvider><AppRoutes /></AdminAuthProvider>;
}
