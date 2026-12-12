import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Large illustrative blood drop with soft ripples and a dashed JCI-colour ring.
export default function DropHero({ className = '', ripple = 'border-blood-300/60' }) {
  const id = useId().replace(/:/g, '');
  const reduceMotion = useReducedMotion();

  return (
    <div className={`relative aspect-square ${className}`} aria-hidden="true">
      {!reduceMotion &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className={`absolute inset-[22%] rounded-full border ${ripple}`}
            initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.9], opacity: [0.55, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, delay: i * 1.4, ease: 'easeOut' }}
          />
        ))}

      <motion.svg
        viewBox="0 0 200 240"
        className="relative h-full w-full"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <linearGradient id={`drop-${id}`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor="#F9979C" />
            <stop offset="0.45" stopColor="#DC2F45" />
            <stop offset="1" stopColor="#7A0F22" />
          </linearGradient>
        </defs>
        <circle
          cx="100"
          cy="152"
          r="94"
          fill="none"
          strokeWidth="2"
          strokeDasharray="3 11"
          strokeLinecap="round"
          className="stroke-jci/70"
        />
        <path
          d="M100 22C100 22 36 104 36 152a64 64 0 0 0 128 0C164 104 100 22 100 22z"
          fill={`url(#drop-${id})`}
        />
        <path
          d="M70 150a32 32 0 0 0 26 31"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.55"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="140" cy="116" r="5" fill="#fff" fillOpacity="0.35" />
      </motion.svg>
    </div>
  );
}
