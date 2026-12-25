import Link from 'next/link';

export default function Logo({ light = false, className = '' }) {
  return (
    <Link href="/" className={`flex items-center gap-2 ${className}`} aria-label="EcoCycle home">
      <svg viewBox="0 0 64 64" className="h-9 w-9 shrink-0" aria-hidden>
        <rect width="64" height="64" rx="16" fill="#0f8a5f" />
        <path d="M32 12c-7 6-14 13-14 22a14 14 0 0 0 28 0c0-9-7-16-14-22z" fill="#c9f2dc" />
        <path d="M32 22v28M32 34l-7-6M32 40l8-7" stroke="#0f8a5f" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
      <span className={`font-display text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-neutral'}`}>
        Eco<span className={light ? 'text-emerald-300' : 'text-primary'}>Cycle</span>
      </span>
    </Link>
  );
}
