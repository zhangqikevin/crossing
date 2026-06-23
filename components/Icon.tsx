import { cn } from "@/lib/cn";

// Shared stroke-icon set (server-safe). Keyed by name.
export const ICON_PATHS: Record<string, React.ReactNode> = {
  workbench: <path d="M4 5h7v7H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 14h7v5H4z" />,
  lookup: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  inventory: (
    <>
      <path d="M3 8l9-4 9 4-9 4-9-4z" />
      <path d="M3 8v8l9 4 9-4V8" />
    </>
  ),
  customers: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20a6 6 0 0112 0M16 6a3 3 0 010 6M21 20a5 5 0 00-4-4.9" />
    </>
  ),
  shipments: (
    <>
      <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" />
      <circle cx="7" cy="17" r="1.6" />
      <circle cx="17" cy="17" r="1.6" />
    </>
  ),
  marketplace: (
    <>
      <path d="M4 9h16l-1-4H5L4 9zM4 9v9a1 1 0 001 1h14a1 1 0 001-1V9" />
      <path d="M9 19v-5h6v5" />
    </>
  ),
  sales: <path d="M4 19V5M4 19h16M8 16v-5M12 16V8M16 16v-3" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
    </>
  ),
  overview: <path d="M4 5h7v7H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 14h7v5H4z" />,
  inbound: (
    <>
      <path d="M12 3v10m0 0 4-4m-4 4-4-4" />
      <path d="M4 17h16v3H4z" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3l9 5-9 5-9-5 9-5z" />
      <path d="M3 13l9 5 9-5" />
    </>
  ),
  megaphone: (
    <>
      <path d="M4 10v4l10 4V6L4 10z" />
      <path d="M14 8a4 4 0 010 8M4 14H3v-4h1" />
    </>
  ),
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />,
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />,
  // Gemini-style 4-point sparkle (filled).
  sparkle: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12 2c.4 3.7 1 5.6 2.4 7s3.3 2 7 2.4c-3.7.4-5.6 1-7 2.4s-2 3.3-2.4 7c-.4-3.7-1-5.6-2.4-7s-3.3-2-7-2.4c3.7-.4 5.6-1 7-2.4S11.6 5.7 12 2z"
    />
  ),
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const body = ICON_PATHS[name];
  if (!body) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-5 w-5", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {body}
    </svg>
  );
}
