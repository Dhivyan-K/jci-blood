import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { EntryRedirect, GuestOnly, RequireAuth } from './components/RouteGuards.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

// Signed-in pages load on demand; the layout shows a skeleton while they arrive.
const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const DonatePage = lazy(() => import('./pages/DonatePage.jsx'));
const RequestPage = lazy(() => import('./pages/RequestPage.jsx'));
const ActivityPage = lazy(() => import('./pages/ActivityPage.jsx'));

export default function App() {
  return (
    // reducedMotion="user": transform/layout animations switch off when the OS asks for less motion.
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route index element={<EntryRedirect />} />

        <Route element={<GuestOnly />}>
          <Route element={<AuthLayout />}>
            <Route path="register" element={<RegisterPage />} />
            <Route path="login" element={<LoginPage />} />
          </Route>
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="home" element={<HomePage />} />
            <Route path="donate" element={<DonatePage />} />
            <Route path="request" element={<RequestPage />} />
            <Route path="activity" element={<ActivityPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MotionConfig>
  );
}
