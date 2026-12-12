import { forwardRef, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

const shakeVariants = {
  idle: { x: 0 },
  shake: { x: [0, -6, 6, -3, 0], transition: { duration: 0.35 } },
};

// Filled input with a floating label and an accent bar that draws in on focus.
// Pass type="password" to get a built-in visibility toggle.
const FloatingField = forwardRef(function FloatingField(
  { label, icon: Icon, error, type = 'text', name, ...inputProps },
  ref,
) {
  const uid = useId().replace(/:/g, '');
  const id = `${name}-${uid}`;
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && revealed ? 'text' : type;

  const { onFocus, onBlur, ...rest } = inputProps;

  return (
    <div>
      <motion.div
        variants={shakeVariants}
        animate={error ? 'shake' : 'idle'}
        className={`relative overflow-hidden rounded-2xl border transition-colors duration-200 ${
          error
            ? 'border-blood-400 bg-blood-50/60'
            : focused
              ? 'border-jci/50 bg-white'
              : 'border-warm-200 bg-warm-50/80 hover:border-warm-300'
        }`}
      >
        {Icon && (
          <Icon
            aria-hidden="true"
            className={`pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 transition-colors ${
              focused ? 'text-jci' : 'text-warm-400'
            }`}
          />
        )}

        <input
          ref={ref}
          id={id}
          name={name}
          type={inputType}
          placeholder=" "
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${id}-error` : undefined}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className={`peer h-14 w-full bg-transparent pb-1 pt-5 text-[15px] text-warm-900 outline-none ${
            Icon ? 'pl-11' : 'pl-4'
          } ${isPassword ? 'pr-12' : 'pr-4'}`}
          {...rest}
        />

        <label
          htmlFor={id}
          className={`pointer-events-none absolute top-[18px] text-[15px] text-warm-500 transition-all duration-200 peer-focus:top-2 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-jci-deep peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-semibold ${
            Icon ? 'left-11' : 'left-4'
          }`}
        >
          {label}
        </label>

        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-warm-500 transition hover:bg-warm-100 hover:text-warm-800"
          >
            {revealed ? (
              <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        )}

        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ scaleX: focused ? 1 : 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-0 left-0 h-[3px] w-full origin-left bg-gradient-to-r from-jci to-blood-500"
        />
      </motion.div>

      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-error`}
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <span className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-blood-600">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {error}
            </span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
});

export default FloatingField;
