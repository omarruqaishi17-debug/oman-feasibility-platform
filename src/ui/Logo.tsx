import { useId } from 'react';

/**
 * Platform mark: three process columns rising like a growth chart in front of a
 * sun on the coastal horizon (Oman's industrial ports). Original artwork; it
 * deliberately avoids national emblems.
 */
export function LogoMark({ size = 36, title }: { size?: number; title?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title} className="logo-mark">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#11679a" />
          <stop offset="1" stopColor="#082b45" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect width="48" height="48" rx="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="48" height="48" fill={`url(#${id}g)`} />
        <circle cx="30" cy="19" r="10" fill="#f2a93b" />
        <path d="M10.5 37V28a3 3 0 0 1 6 0v9Z M20.5 37V21a3 3 0 0 1 6 0v16Z M30.5 37V14a3 3 0 0 1 6 0v23Z" fill="#fff" />
        <path d="M16.5 31.5h4M26.5 25.5h4" stroke="#fff" strokeWidth="1.6" />
        <path
          d="M5 41.6c3.2 0 3.2-1.8 6.4-1.8s3.2 1.8 6.4 1.8 3.2-1.8 6.4-1.8 3.2 1.8 6.4 1.8 3.2-1.8 6.4-1.8 3.2 1.8 6.4 1.8"
          fill="none"
          stroke="#6fc0ea"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
