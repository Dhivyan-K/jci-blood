
import { useState } from 'react';
import { BRAND } from '../lib/brand.js';

const sizes = {
  navbar: { box: 'h-12 w-12 sm:h-16 sm:w-16', text: 'text-[17px]' },
  sm: { box: 'h-10 w-10', text: 'text-[17px]' },
  md: { box: 'h-10 w-10', text: 'text-xl' },
  lg: { box: 'h-12 w-12', text: 'text-2xl' },
};

// Placeholder mark shown if the supplied logo cannot be loaded.
function PlaceholderMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full" role="img" aria-label={BRAND.name}>
      <circle cx="24" cy="24" r="21" className="fill-white stroke-jci" strokeWidth="3" />
      <path
        d="M24 9c0 0-9.5 11-9.5 18a9.5 9.5 0 0 0 19 0C33.5 20 24 9 24 9z"
        className="fill-blood-600"
      />
      <path
        d="M20 28a4.5 4.5 0 0 0 4.5 4.5"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />
    </svg>
  );
}

export default function BrandLogo({ size = 'md', tone = 'dark' }) {
  const [logoState, setLogoState] = useState('loading');
  const s = sizes[size] ?? sizes.md;
  const light = tone === 'light';

  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`relative inline-flex shrink-0 overflow-hidden rounded-xl ${s.box}`}>
        <img
          src={BRAND.logoUrl}
          alt="JCI Karur Diamond logo"
          onLoad={() => setLogoState('ready')}
          onError={() => setLogoState('missing')}
          className={`h-full w-full rounded-xl object-contain ${
            logoState === 'ready' ? '' : 'hidden'
          }`}
        />
        {logoState !== 'ready' && <PlaceholderMark />}
      </span>

      <span className={`font-display font-bold leading-none tracking-tight ${s.text}`}>
        <span className={light ? 'text-white' : 'text-jci-deep'}>JCI</span>{' '}
        <span className={light ? 'text-white/95' : 'text-blood-800'}>
          Blood Connect
        </span>
      </span>
    </span>
  );
}
