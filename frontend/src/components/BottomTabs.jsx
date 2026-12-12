import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { NAV_ITEMS } from './navItems.js';
import { easeOut } from '../lib/motion.js';

// Phone-only tab bar (hidden from md up, where the floating pill carries the links).
export default function BottomTabs() {
  return (
    <motion.nav
      aria-label="Primary"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: easeOut, delay: 0.15 }}
      className="fixed inset-x-3 bottom-3 z-40 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="isolate mx-auto flex max-w-sm items-center rounded-3xl bg-white/85 p-1.5 shadow-pill ring-1 ring-blood-100 backdrop-blur-xl">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors ${
                isActive ? 'text-blood-800' : 'text-warm-500'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 -z-10 rounded-2xl bg-blood-50 ring-1 ring-blood-100"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </motion.nav>
  );
}
