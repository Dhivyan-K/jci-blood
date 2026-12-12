import { motion } from 'framer-motion';
import BloodCell from './BloodCell.jsx';
import PulseLine from './PulseLine.jsx';

// Drifting blood cells + a heartbeat trace. Low contrast on purpose so content stays in front.
const cells = [
  { pos: 'left-[-2rem] top-[14%]', size: 'h-24 w-24', opacity: 'opacity-30', blur: '', dx: 14, dy: 22, dr: 10, t: 19 },
  { pos: 'right-[6%] top-[9%]', size: 'h-14 w-14', opacity: 'opacity-35', blur: '', dx: -10, dy: 16, dr: -12, t: 15 },
  { pos: 'right-[-3rem] top-[42%]', size: 'h-40 w-40', opacity: 'opacity-20', blur: 'blur-[2px]', dx: -18, dy: 26, dr: 8, t: 24 },
  { pos: 'left-[12%] top-[58%]', size: 'h-10 w-10', opacity: 'opacity-30', blur: '', dx: 12, dy: -18, dr: -14, t: 17 },
  { pos: 'left-[44%] top-[6%]', size: 'h-8 w-8', opacity: 'opacity-25', blur: '', dx: 8, dy: 14, dr: 12, t: 21 },
  { pos: 'right-[26%] bottom-[16%]', size: 'h-20 w-20', opacity: 'opacity-25', blur: 'blur-[1px]', dx: -12, dy: -20, dr: 9, t: 22 },
];

export default function BloodBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-blush-50"
    >
      {/* soft light: warm blush bloom + a restrained touch of JCI colour */}
      <div className="absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-blood-200/50 blur-3xl" />
      <div className="absolute -bottom-48 -left-32 h-[30rem] w-[30rem] rounded-full bg-jci/10 blur-3xl" />
      <div className="absolute left-1/3 top-1/2 h-72 w-72 rounded-full bg-blush-200/70 blur-3xl" />

      {cells.map((cell, index) => (
        <motion.div
          key={index}
          className={`absolute ${cell.pos} ${cell.size} ${cell.opacity} ${cell.blur}`}
          animate={{ x: [0, cell.dx, 0], y: [0, cell.dy, 0], rotate: [0, cell.dr, 0] }}
          transition={{ duration: cell.t, repeat: Infinity, ease: 'easeInOut' }}
        >
          <BloodCell className="h-full w-full" />
        </motion.div>
      ))}

      <div className="absolute inset-x-0 bottom-6 h-24 opacity-70 sm:bottom-10 sm:h-28">
        <PulseLine className="stroke-blood-300/70" />
      </div>
    </div>
  );
}
