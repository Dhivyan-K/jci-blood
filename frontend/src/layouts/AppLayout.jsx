import { Suspense } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import BloodBackground from '../components/BloodBackground.jsx';
import BottomTabs from '../components/BottomTabs.jsx';
import Navbar from '../components/Navbar.jsx';
import { PageSkeleton } from '../components/Skeletons.jsx';
import { pageSwap } from '../lib/motion.js';

// Shell for every signed-in page: ambient background, floating navbar, phone tab bar.
export default function AppLayout() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <div className="relative min-h-screen">
      <BloodBackground />
      <Navbar />

      <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-28 sm:px-6 md:pb-20 md:pt-32">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            variants={pageSwap}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomTabs />
    </div>
  );
}
