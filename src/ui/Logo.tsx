import { useId } from 'react';

/**
 * Platform mark "Rising sail": a dhow sail that doubles as an upward growth curve, sailing on a
 * single horizon stroke, with a gold point where the curve peaks (the investment decision).
 * Original artwork; it deliberately avoids national emblems.
 */
export function LogoMark({ size = 36, title }: { size?: number; title?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title} className="logo-mark">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b4a7a" />
          <stop offset="1" stopColor="#07152a" />
        </linearGradient>
        <linearGradient id={`${id}sail`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#6fd3ff" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill={`url(#${id}bg)`} />
      <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="13.25" fill="none" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1.5" />
      <path d="M13 34.5C16.5 23.5 24.5 14.5 36 10.5 31.6 18 30 26 31 34.5Z" fill={`url(#${id}sail)`} />
      <path d="M21.5 34.5C22.8 28.5 25.6 23 29.6 18.6" fill="none" stroke="#07152a" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M9.5 38.5C18.5 35.8 29 35.8 39 33" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="36" cy="10.5" r="2.6" fill="#f5b64a" />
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
