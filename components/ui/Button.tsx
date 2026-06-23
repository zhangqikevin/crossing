import Link from "next/link";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";
type Surface = "store" | "console";

const SIZE: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-5 text-sm gap-2 rounded-xl",
};

// surface-aware variant styles
function variantCls(variant: Variant, surface: Surface): string {
  if (surface === "console") {
    switch (variant) {
      case "primary":
        return "bg-console text-white shadow-console-glow hover:bg-violet-600 active:translate-y-px";
      case "secondary":
        return "border border-console-line bg-white/5 text-slate-200 hover:bg-white/10";
      case "ghost":
        return "text-slate-300 hover:bg-white/5";
      case "danger":
        return "bg-danger text-white hover:brightness-110 active:translate-y-px";
    }
  }
  switch (variant) {
    case "primary":
      return "bg-brand text-white shadow-brand-glow hover:bg-brand-700 active:translate-y-px";
    case "secondary":
      return "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400";
    case "ghost":
      return "text-slate-600 hover:bg-slate-100";
    case "danger":
      return "bg-danger text-white hover:brightness-110 active:translate-y-px";
  }
}

const BASE =
  "relative inline-flex items-center justify-center overflow-hidden font-semibold tracking-tight transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60";

function Shimmer() {
  return (
    <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

type CommonProps = {
  variant?: Variant;
  size?: Size;
  surface?: Surface;
  shimmer?: boolean; // doors only
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
};

type ButtonProps = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps | "type"> & {
    href?: undefined;
    type?: "button" | "submit" | "reset";
  };

type LinkProps = CommonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps | "href"> & {
    href: string;
  };

export function Button(props: ButtonProps | LinkProps) {
  const {
    variant = "primary",
    size = "md",
    surface = "store",
    shimmer = false,
    loading = false,
    fullWidth = false,
    className,
    children,
    ...rest
  } = props;

  const classes = cn(
    "group",
    BASE,
    SIZE[size],
    variantCls(variant, surface),
    fullWidth && "w-full",
    className
  );

  const inner = (
    <>
      {shimmer && <Shimmer />}
      {loading && <Spinner />}
      <span className={cn("relative inline-flex items-center gap-2", loading && "opacity-90")}>{children}</span>
    </>
  );

  if ("href" in props && props.href !== undefined) {
    const { href, ...anchorRest } = rest as React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
    return (
      <Link href={props.href} className={classes} {...anchorRest}>
        {inner}
      </Link>
    );
  }

  const { type = "button", disabled, ...btnRest } = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button type={type} disabled={disabled || loading} className={classes} {...btnRest}>
      {inner}
    </button>
  );
}
