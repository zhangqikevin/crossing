// Crossing brand mark — isometric 4-cube "box", magenta→violet→cyan gradient.
// Inline SVG so it stays crisp at any size and adapts to light/dark sidebars
// (the cross gaps are transparent and take the surface color behind them).

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} role="img" aria-label="Crossing">
      <defs>
        <linearGradient id="crossingLogo" x1="0" y1="0.15" x2="1" y2="0.85">
          <stop offset="0%" stopColor="#e5309b" />
          <stop offset="48%" stopColor="#7b41c4" />
          <stop offset="100%" stopColor="#26abe0" />
        </linearGradient>
      </defs>
      <g>
        <polygon points="144.5,116.3 256.0,180.7 256.0,309.4 144.5,245.1" fill="url(#crossingLogo)" />
        <polygon points="144.5,116.3 256.0,180.7 256.0,309.4 144.5,245.1" fill="#000" fillOpacity={0.26} />
        <polygon points="367.5,116.3 256.0,180.7 256.0,309.4 367.5,245.1" fill="url(#crossingLogo)" />
        <polygon points="367.5,116.3 256.0,180.7 256.0,309.4 367.5,245.1" fill="#000" fillOpacity={0.1} />
        <polygon points="256.0,51.9 367.5,116.3 256.0,180.7 144.5,116.3" fill="url(#crossingLogo)" />
        <polygon points="275.0,191.6 386.5,256.0 386.5,384.8 275.0,320.4" fill="url(#crossingLogo)" />
        <polygon points="275.0,191.6 386.5,256.0 386.5,384.8 275.0,320.4" fill="#000" fillOpacity={0.26} />
        <polygon points="498.0,191.6 386.5,256.0 386.5,384.8 498.0,320.4" fill="url(#crossingLogo)" />
        <polygon points="498.0,191.6 386.5,256.0 386.5,384.8 498.0,320.4" fill="#000" fillOpacity={0.1} />
        <polygon points="386.5,127.2 498.0,191.6 386.5,256.0 275.0,191.6" fill="url(#crossingLogo)" />
        <polygon points="14.0,191.6 125.5,256.0 125.5,384.8 14.0,320.4" fill="url(#crossingLogo)" />
        <polygon points="14.0,191.6 125.5,256.0 125.5,384.8 14.0,320.4" fill="#000" fillOpacity={0.26} />
        <polygon points="237.0,191.6 125.5,256.0 125.5,384.8 237.0,320.4" fill="url(#crossingLogo)" />
        <polygon points="237.0,191.6 125.5,256.0 125.5,384.8 237.0,320.4" fill="#000" fillOpacity={0.1} />
        <polygon points="125.5,127.2 237.0,191.6 125.5,256.0 14.0,191.6" fill="url(#crossingLogo)" />
        <polygon points="144.5,266.9 256.0,331.3 256.0,460.1 144.5,395.7" fill="url(#crossingLogo)" />
        <polygon points="144.5,266.9 256.0,331.3 256.0,460.1 144.5,395.7" fill="#000" fillOpacity={0.26} />
        <polygon points="367.5,266.9 256.0,331.3 256.0,460.1 367.5,395.7" fill="url(#crossingLogo)" />
        <polygon points="367.5,266.9 256.0,331.3 256.0,460.1 367.5,395.7" fill="#000" fillOpacity={0.1} />
        <polygon points="256.0,202.6 367.5,266.9 256.0,331.3 144.5,266.9" fill="url(#crossingLogo)" />
      </g>
    </svg>
  );
}
