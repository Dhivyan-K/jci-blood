import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import useClickOutside from '../hooks/useClickOutside.js';
import { popIn } from '../lib/motion.js';

// Generic dropdown. `trigger` is a render function: ({ open, toggle }) => ReactNode.
// On phones the panel spans the navbar pill; from `sm` up it anchors under its trigger.
export default function Popover({ trigger, children, panelClassName = 'sm:w-80' }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((value) => !value), []);

  useClickOutside(wrapperRef, close, open);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  return (
    <div ref={wrapperRef} className="sm:relative">
      {trigger({ open, toggle })}
      <AnimatePresence>
        {open && (
          <motion.div
            variants={popIn}
            initial="hidden"
            animate="show"
            exit="exit"
            className={`absolute inset-x-2 top-full z-50 mt-3 origin-top rounded-3xl bg-white p-2 shadow-panel ring-1 ring-blood-100 sm:inset-x-auto sm:right-0 sm:origin-top-right ${panelClassName}`}
          >
            {typeof children === 'function' ? children({ close }) : children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
