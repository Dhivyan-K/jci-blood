import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import BrandLogo from './BrandLogo.jsx';
import DropHero from './DropHero.jsx';
import PulseLine from './PulseLine.jsx';
import { easeOut } from '../lib/motion.js';

// Persistent brand panel beside the Register / Login forms.
// On phones it collapses to a short banner with a JCI-colour wave.
export default function AuthPanel({ copy }) {
  const reduceMotion = useReducedMotion();

  return (
    <aside className="relative isolate overflow-hidden bg-gradient-to-br from-blood-700 via-blood-800 to-blood-950 px-6 pb-20 pt-7 text-white lg:flex lg:min-h-[calc(100vh-2rem)] lg:flex-col lg:rounded-[2rem] lg:px-12 lg:pb-44 lg:pt-11">
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blood-500/30 blur-3xl" />

      <BrandLogo tone="light" size="md" />

      <div className="hidden flex-1 flex-col justify-center lg:flex">
        <div className="grid items-center gap-6 xl:grid-cols-[1fr_auto]">
          <div className="min-h-[13rem]">
            <AnimatePresence mode="wait">
              <motion.div
                key={copy.key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: easeOut } }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.18 } }}
              >
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blood-200">
                  {copy.eyebrow}
                </p>
                <h2 className="mt-4 font-display text-5xl font-bold leading-[1.05] tracking-tight">
                  {copy.headline}
                </h2>
                <p className="mt-5 max-w-sm text-lg leading-relaxed text-blood-100">{copy.body}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <DropHero className="hidden w-44 xl:block" ripple="border-white/30" />
        </div>
      </div>

      {/* JCI-colour wave footing with a heartbeat trace running through it */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 lg:h-44">
        <motion.svg
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          className="absolute bottom-0 h-full w-[112%] max-w-none -left-[6%]"
          animate={reduceMotion ? undefined : { x: ['0%', '-3%', '0%'] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M0 70 C260 135 520 10 760 62 C1000 114 1220 146 1440 48 L1440 180 L0 180 Z"
            className="fill-jci-deep/60"
          />
          <path
            d="M0 104 C240 66 500 150 780 104 C1040 62 1240 104 1440 84 L1440 180 L0 180 Z"
            className="fill-jci"
          />
        </motion.svg>
        <div className="absolute inset-x-0 bottom-3 h-14 opacity-90 lg:bottom-6 lg:h-20">
          <PulseLine className="stroke-white/80" strokeWidth={2} />
        </div>
      </div>
    </aside>
  );
}
