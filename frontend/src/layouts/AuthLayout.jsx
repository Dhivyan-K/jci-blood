import { Suspense } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import AuthPanel from '../components/AuthPanel.jsx';
import BloodBackground from '../components/BloodBackground.jsx';
import { FormSkeleton } from '../components/Skeletons.jsx';
import { pageSwap } from '../lib/motion.js';

const PANEL_COPY = {
  '/register': {
    key: 'register',
    eyebrow: 'Join the community',
    headline: 'Every drop starts with one yes.',
    body: 'Create your JCI Blood Connect account and be ready the moment someone needs you.',
  },
  '/login': {
    key: 'login',
    eyebrow: 'Welcome back',
    headline: 'Good to see you, lifesaver.',
    body: 'Log in to give blood, or to reach donors when it matters most.',
  },
};

// The brand panel stays mounted while only the form area swaps between Register and Login.
export default function AuthLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const copy = PANEL_COPY[location.pathname] ?? PANEL_COPY['/register'];

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-4 lg:p-4">
      <BloodBackground />
      <AuthPanel copy={copy} />

      <main className="relative z-10 -mt-7 flex min-h-[calc(100vh-9rem)] flex-col justify-center rounded-t-[2rem] bg-white px-6 pb-12 pt-10 shadow-[0_-12px_30px_-12px_rgba(56,7,16,0.25)] sm:px-10 lg:mt-0 lg:min-h-0 lg:rounded-none lg:bg-transparent lg:px-14 lg:py-12 lg:shadow-none">
        <div className="mx-auto w-full max-w-md">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageSwap}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <Suspense fallback={<FormSkeleton />}>{outlet}</Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
