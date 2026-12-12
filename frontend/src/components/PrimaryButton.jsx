import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const looks = {
  solid:
    'bg-gradient-to-b from-blood-500 to-blood-700 text-white shadow-button hover:from-blood-500 hover:to-blood-800',
  deep: 'bg-blood-800 text-white shadow-button hover:bg-blood-900',
  outline: 'bg-white text-blood-700 ring-1 ring-blood-200 hover:bg-blood-50',
};

export default function PrimaryButton({
  children,
  look = 'solid',
  loading = false,
  className = '',
  type = 'button',
  ...props
}) {
  const inactive = loading || props.disabled;

  return (
    <motion.button
      type={type}
      whileHover={inactive ? undefined : { y: -2 }}
      whileTap={inactive ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${looks[look]} ${className}`}
      {...props}
      disabled={inactive}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </motion.button>
  );
}
