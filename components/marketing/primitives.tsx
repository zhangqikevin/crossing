import Link from "next/link";
import { cn } from "@/lib/cn";

// ──────────────────────────────────────────────────────────────────────────
// Reusable marketing primitives (server-safe — no hooks).
// Dark, premium "dealer-grade" theme used across the public landing page.
// ──────────────────────────────────────────────────────────────────────────

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "lg";

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-brand-500 to-brand-600 text-white ring-1 ring-inset ring-white/15 shadow-[0_10px_30px_-8px_rgba(99,102,241,0.65)] hover:from-brand-400 hover:to-brand-500 hover:shadow-[0_14px_40px_-8px_rgba(99,102,241,0.8)]",
  secondary:
    "bg-white/[0.06] text-white ring-1 ring-inset ring-white/15 backdrop-blur hover:bg-white/[0.12]",
  ghost: "text-slate-300 hover:text-white",
};

const SIZE: Record<Size, string> = {
  md: "px-5 py-2.5 text-sm",
  lg: "px-6 py-3.5 text-[15px]",
};

export function CTAButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className,
  arrow = false,
}: {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  arrow?: boolean;
}) {
  const external = href.startsWith("mailto:") || href.startsWith("http");
  const cls = cn(
    "group inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-tight transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
    VARIANT[variant],
    SIZE[size],
    className
  );
  const inner = (
    <>
      {children}
      {arrow && (
        <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
          →
        </span>
      )}
    </>
  );
  if (external) {
    return (
      <a href={href} className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

const TONE: Record<string, string> = {
  indigo: "text-brand-300 ring-brand-400/30 bg-brand-500/10",
  cyan: "text-cyan-300 ring-cyan-400/30 bg-cyan-500/10",
  gold: "text-amber-300 ring-amber-400/30 bg-amber-500/10",
  emerald: "text-emerald-300 ring-emerald-400/30 bg-emerald-500/10",
};

export function Eyebrow({ children, tone = "indigo" }: { children: React.ReactNode; tone?: keyof typeof TONE }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ring-1 ring-inset",
        TONE[tone]
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

// Section wrapper: consistent vertical rhythm + optional centered header block.
export function Section({
  id,
  eyebrow,
  eyebrowTone,
  title,
  subtitle,
  children,
  center = false,
  className,
  containerClassName,
}: {
  id?: string;
  eyebrow?: string;
  eyebrowTone?: keyof typeof TONE;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  center?: boolean;
  className?: string;
  containerClassName?: string;
}) {
  return (
    <section id={id} className={cn("relative scroll-mt-24 px-6 py-20 sm:py-28", className)}>
      <div className={cn("mx-auto w-full max-w-6xl", containerClassName)}>
        {(eyebrow || title || subtitle) && (
          <div className={cn("max-w-3xl", center && "mx-auto text-center")}>
            {eyebrow && <Eyebrow tone={eyebrowTone}>{eyebrow}</Eyebrow>}
            {title && (
              <h2 className={cn("mt-5 text-3xl font-bold tracking-tight text-white sm:text-[2.6rem] sm:leading-[1.1]")}>
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-4 text-lg leading-relaxed text-slate-400">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

// Subtle radial glow blob for section ambience.
export function Glow({ className }: { className?: string }) {
  return <div aria-hidden className={cn("pointer-events-none absolute rounded-full blur-3xl animate-glow", className)} />;
}

// Faint dot grid overlay.
export function DotGrid({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 opacity-[0.06] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:28px_28px]",
        className
      )}
    />
  );
}

// Check-bullet list item.
export function CheckItem({ children, tone = "emerald" }: { children: React.ReactNode; tone?: "emerald" | "cyan" | "indigo" }) {
  const ring =
    tone === "cyan" ? "text-cyan-300 ring-cyan-400/20 bg-cyan-500/10" : tone === "indigo" ? "text-brand-300 ring-brand-400/20 bg-brand-500/10" : "text-emerald-300 ring-emerald-400/20 bg-emerald-500/10";
  return (
    <li className="flex items-start gap-3">
      <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ring-1 ring-inset", ring)}>
        <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12l5 5L20 6" />
        </svg>
      </span>
      <span className="text-[15px] leading-relaxed text-slate-300">{children}</span>
    </li>
  );
}

// Small status pill (e.g. "Live", "Eligible").
export function Tag({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "emerald" | "cyan" | "gold" | "indigo" }) {
  const styles: Record<string, string> = {
    slate: "bg-white/5 text-slate-300 ring-white/10",
    emerald: "bg-emerald-500/10 text-emerald-300 ring-emerald-400/20",
    cyan: "bg-cyan-500/10 text-cyan-300 ring-cyan-400/20",
    gold: "bg-amber-500/10 text-amber-300 ring-amber-400/20",
    indigo: "bg-brand-500/10 text-brand-300 ring-brand-400/20",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset", styles[tone])}>
      {children}
    </span>
  );
}

// Glassy panel used to frame product mockups.
export function GlassPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 bg-slate-900/70 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl",
        className
      )}
    >
      {children}
    </div>
  );
}

// Faux app window top-bar (three dots + label) for the "terminal" feel.
export function WindowBar({ label, live = false }: { label: string; live?: boolean }) {
  return (
    <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
      <span className="flex gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
      </span>
      <span className="ml-2 truncate text-xs font-medium text-slate-400">{label}</span>
      {live && (
        <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          Live
        </span>
      )}
    </div>
  );
}
