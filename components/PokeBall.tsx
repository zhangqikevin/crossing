// Clean, flat, recognizable Poké Ball — the brand mark. Not cartoonish.
export function PokeBall({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <clipPath id="pbclip">
          <circle cx="50" cy="50" r="46" />
        </clipPath>
      </defs>
      <g clipPath="url(#pbclip)">
        <rect x="0" y="0" width="100" height="50" fill="#ee1515" />
        <rect x="0" y="50" width="100" height="50" fill="#fafafa" />
        <rect x="0" y="43" width="100" height="14" fill="#111827" />
      </g>
      <circle cx="50" cy="50" r="46" fill="none" stroke="#111827" strokeWidth="3.5" />
      <circle cx="50" cy="50" r="15" fill="#fafafa" stroke="#111827" strokeWidth="3.5" />
      <circle cx="50" cy="50" r="6" fill="#fff" stroke="#111827" strokeWidth="2.5" />
    </svg>
  );
}

// Monochrome outline variant for subtle watermarks (inherits currentColor).
export function PokeBallOutline({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden>
      <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="3" />
      <path d="M4 50h31M65 50h31" stroke="currentColor" strokeWidth="3" />
      <circle cx="50" cy="50" r="15" stroke="currentColor" strokeWidth="3" />
      <circle cx="50" cy="50" r="6" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}
