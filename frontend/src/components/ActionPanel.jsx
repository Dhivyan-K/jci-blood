import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { easeOut } from '../lib/motion.js';

const tones = {
  donate: {
    shell: 'bg-gradient-to-br from-blood-600 via-blood-700 to-blood-900 text-white shadow-panel',
    body: 'text-blood-100',
    badge: 'bg-white/15 text-white ring-1 ring-white/30',
    chip: 'bg-white/15 text-white ring-1 ring-white/25',
    watermark: 'text-white/[0.08]',
    button: 'bg-white text-blood-700',
    shape: 'border-2 border-jci/60',
  },
  request: {
    shell: 'bg-white text-blood-900 shadow-soft ring-1 ring-blood-100',
    body: 'text-warm-600',
    badge: 'bg-jci text-white',
    chip: 'bg-blush-100 text-blood-700 ring-1 ring-blood-100',
    watermark: 'text-blood-600/[0.06]',
    button: 'bg-blood-800 text-white',
    shape: 'bg-jci/10',
  },
};

export default function ActionPanel({ to, tone, icon: Icon, title, description, cta, index = 0 }) {
  const t = tones[tone];

  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.65, ease: easeOut, delay: index * 0.12 }}
      // On large screens the hovered panel gently takes more room from its neighbour.
      className="min-w-0 lg:flex-1 lg:transition-[flex-grow] lg:duration-500 lg:hover:grow-[1.22]"
    >
      <motion.div
        initial="rest"
        animate="rest"
        whileHover="hover"
        whileTap="tap"
        variants={{ rest: { y: 0, scale: 1 }, hover: { y: -8 }, tap: { scale: 0.985 } }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="h-full"
      >
        <Link
          to={to}
          className={`relative flex h-full min-h-[21rem] flex-col overflow-hidden rounded-[1.75rem] p-7 sm:min-h-[23rem] sm:p-9 ${t.shell}`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full ${t.shape}`}
          />

          <motion.span
            aria-hidden="true"
            variants={{ rest: { rotate: -8, scale: 1 }, hover: { rotate: 0, scale: 1.1 } }}
            transition={{ type: 'spring', stiffness: 160, damping: 18 }}
            className={`pointer-events-none absolute -bottom-10 -right-8 ${t.watermark}`}
          >
            <Icon className="h-64 w-64" strokeWidth={1} />
          </motion.span>

          <motion.span
            aria-hidden="true"
            variants={{
              rest: { x: '-140%', transition: { duration: 0 } },
              hover: { x: '420%', transition: { duration: 0.9, ease: 'easeInOut' } },
            }}
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />

          <div className="relative flex items-start justify-between">
            <motion.span
              variants={{ rest: { rotate: 0 }, hover: { rotate: -6, scale: 1.06 } }}
              transition={{ type: 'spring', stiffness: 300, damping: 16 }}
              className={`flex h-16 w-16 items-center justify-center rounded-2xl ${t.badge}`}
            >
              <motion.span
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                className="flex"
              >
                <Icon className="h-8 w-8" aria-hidden="true" />
              </motion.span>
            </motion.span>

            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${t.chip}`}>
              Available
            </span>
          </div>

          <h2 className="relative mt-8 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {title}
          </h2>
          <p className={`relative mt-2 max-w-xs flex-1 text-[15px] leading-relaxed ${t.body}`}>
            {description}
          </p>

          <span
            className={`relative mt-7 inline-flex h-12 items-center gap-2 self-start rounded-full px-6 text-[15px] font-semibold shadow-lg shadow-black/10 ${t.button}`}
          >
            {cta}
            <motion.span
              variants={{ rest: { x: 0 }, hover: { x: 5 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              className="flex"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.span>
          </span>
        </Link>
      </motion.div>
    </motion.div>
  );
}
