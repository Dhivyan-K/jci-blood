import { useId } from 'react';

// A red blood cell: biconcave disc with a soft highlight.
export default function BloodCell({ className = '' }) {
  const id = useId().replace(/:/g, '');

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`cell-${id}`} cx="42%" cy="38%" r="70%">
          <stop offset="0" stopColor="#F9979C" />
          <stop offset="0.55" stopColor="#DC2F45" />
          <stop offset="1" stopColor="#9E1229" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={`url(#cell-${id})`} />
      <ellipse cx="50" cy="50" rx="21" ry="19" fill="#7A0F22" opacity="0.28" />
      <ellipse cx="37" cy="33" rx="13" ry="7" fill="#fff" opacity="0.28" transform="rotate(-30 37 33)" />
    </svg>
  );
}
