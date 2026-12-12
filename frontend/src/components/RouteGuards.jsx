import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';

// Signed-in pages: anonymous visitors are sent to Login (and returned afterwards).
export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

// Register / Login: authenticated users are sent Home until they log out.
export function GuestOnly() {
  const { user } = useAuth();

  if (user) return <Navigate to="/home" replace />;
  return <Outlet />;
}

// "/" decides where a visitor starts: Register for newcomers, Home if already signed in.
export function EntryRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? '/home' : '/register'} replace />;
}
