import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Hourglass } from 'lucide-react';
import PulseLine from './PulseLine.jsx';
import { easeOut } from '../lib/motion.js';

// Honest placeholder for features outside this stage. It never calls the backend.
export default function ComingSoon({ icon: Icon, title, description }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: easeOut }}
      aria-labelledby="coming-soon-title"
      className="mx-auto max-w-lg py-6 text-center sm:py-14"
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="mx-auto flex h-24 w-24 items-center justify-center rounded-[1.75rem] bg-gradient-to-br from-blood-500 to-blood-800 text-white shadow-panel ring-4 ring-jci/20"
      >
        <Icon className="h-11 w-11" aria-hidden="true" />
      </motion.div>

      <div className="mx-auto mt-8 h-10 w-48 opacity-80">
        <PulseLine className="stroke-blood-400" strokeWidth={2} />
      </div>

      <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-jci-soft px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-jci-deep">
        <Hourglass className="h-3.5 w-3.5" aria-hidden="true" />
        Available
      </span>

      <h1
        id="coming-soon-title"
        className="mt-5 font-display text-4xl font-bold tracking-tight text-blood-900 sm:text-5xl"
      >
        {title}
      </h1>
      <p className="mx-auto mt-4 max-w-md text-[17px] leading-relaxed text-warm-600">
        {description}
      </p>

      <Link
        to="/home"
        className="mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-blood-700 shadow-pill ring-1 ring-blood-100 transition hover:bg-blood-50"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>
    </motion.section>
  );
}
