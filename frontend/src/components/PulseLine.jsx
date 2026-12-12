import { motion, useReducedMotion } from 'framer-motion';

// A heartbeat trace that draws itself, fades, and repeats.
const beat = (x) =>
  ` L${x} 60 L${x + 14} 60 L${x + 30} 18 L${x + 52} 104 L${x + 70} 46 L${x + 82} 60`;
const PATH = `M0 60${[170, 620, 1010].map(beat).join('')} L1200 60`;

export default function PulseLine({ className = 'stroke-blood-300/60', strokeWidth = 2.5 }) {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
      className="h-full w-full"
      aria-hidden="true"
    >
      <motion.path
        d={PATH}
        fill="none"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={className}
        initial={{ pathLength: reduceMotion ? 1 : 0, opacity: reduceMotion ? 0.6 : 1 }}
        animate={reduceMotion ? undefined : { pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', times: [0, 0.7, 1] }}
      />
    </svg>
  );
}
