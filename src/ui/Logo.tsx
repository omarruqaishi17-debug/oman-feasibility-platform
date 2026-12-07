import { useId } from 'react';

/**
 * Platform mark "Sprout": a factory whose sawtooth roof rises step by step like a bar chart
 * (data → analysis → decision), its chimney growing a leaf instead of smoke, under a soft desert sun.
 * Light sage, mint and warm-sand palette on a light tile so it reads on both dark and light themes.
 * Original artwork; it deliberately avoids national emblems.
 */
export function LogoMark({ size = 36, title }: { size?: number; title?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title} className="logo-mark">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7faf8" />
          <stop offset="1" stopColor="#dbe8e1" />
        </linearGradient>
        <linearGradient id={`${id}lf`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#3fa877" />
          <stop offset="1" stopColor="#a6e6c2" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id}bg)`} />
      <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="12.25" fill="none" stroke="#5c7a6b" strokeOpacity="0.22" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="4" fill="#f3e3b3" />
      <path d="M9 38V31.5L16.5 27V38Z" fill="#c4ded1" />
      <path d="M17.5 38V27.5L25 22V38Z" fill="#91caac" />
      <path d="M26 38V22.6L28.5 20.8V13.5Q28.5 12.6 29.4 12.6H32.6Q33.5 12.6 33.5 13.5V38Z" fill="#55a983" />
      <path d="M31 12.6C31.3 7.4 34.4 4.9 39.4 4.4C39 9.4 36.2 12.2 31 12.6Z" fill={`url(#${id}lf)`} />
      <path d="M31.4 12.2Q34.6 9 38.4 5.4" fill="none" stroke="#f7faf8" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M7.5 38.6H40.5" stroke="#4d6a5c" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** Mark + wordmark, used in the sidebar and on the cover of exports. */
export function LogoLockup({ size = 40, sub }: { size?: number; sub?: string }) {
  return (
    <span className="lockup">
      <LogoMark size={size} />
      <span className="lockup-text">
        <span className="lockup-name">
          Oman <span className="lockup-thin">Feasibility Platform</span>
        </span>
        {sub && <span className="lockup-sub">{sub}</span>}
      </span>
    </span>
  );
}
