import { STATUS_LABEL, SHIPMENT_STATUS_LABEL, CUSTOMER_TYPE_LABEL, MKT_STATUS_LABEL } from "@/lib/format";
import { PokeBallOutline } from "@/components/PokeBall";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";

// 统一展示层基元（无 hooks，可在服务端组件使用）。

export function Card({
  className = "",
  dark = false,
  hover = false,
  children,
}: {
  className?: string;
  dark?: boolean;
  hover?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        dark
          ? "rounded-2xl border border-console-line bg-console-panel p-5"
          : "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card",
        hover && !dark && "transition-shadow hover:shadow-card-hover",
        className
      )}
    >
      {children}
    </div>
  );
}

export function StatTile({
  label,
  value,
  delta,
  icon,
  dark = false,
}: {
  label: string;
  value: string;
  delta?: { text: string; tone?: "ok" | "danger" | "muted" };
  icon?: string;
  dark?: boolean;
}) {
  const tone = delta?.tone ?? "ok";
  const toneCls = tone === "danger" ? "text-danger" : tone === "muted" ? "text-slate-400" : "text-ok";
  const glyph = tone === "danger" ? "▼" : tone === "muted" ? "" : "▲";
  return (
    <Card dark={dark}>
      <div className="flex items-center gap-3">
        {icon && (
          <span
            className={cn(
              "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
              dark ? "bg-white/10 text-white" : "bg-slate-900 text-white"
            )}
          >
            <Icon name={icon} className="h-[18px] w-[18px]" />
          </span>
        )}
        <div className="min-w-0">
          <div className={cn("text-[11px] font-semibold uppercase tracking-[0.14em]", dark ? "text-slate-400" : "text-slate-500")}>
            {label}
          </div>
          <div className={cn("mt-0.5 truncate text-xl font-bold tracking-tight tabular-nums", dark ? "text-white" : "text-ink")}>
            {value}
          </div>
        </div>
      </div>
      {delta && (
        <div className={cn("mt-2 flex items-center gap-1 text-xs font-medium", toneCls)}>
          {glyph && <span className="text-[10px]">{glyph}</span>}
          {delta.text}
        </div>
      )}
    </Card>
  );
}

const STATUS_STYLE: Record<string, { box: string; dot: string }> = {
  IN_STOCK: { box: "bg-emerald-50 text-emerald-700", dot: "bg-ok" },
  LISTED: { box: "bg-amber-50 text-amber-700", dot: "bg-warn" },
  SOLD: { box: "bg-slate-100 text-slate-600", dot: "bg-sold" },
  IN_TRANSIT: { box: "bg-sky-50 text-sky-700", dot: "bg-info" },
  RESERVED: { box: "bg-violet-50 text-violet-700", dot: "bg-violet-500" },
};

const MKT_STYLE: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700",
  RESERVED: "bg-amber-50 text-amber-700",
  PENDING: "bg-amber-50 text-amber-700",
  CONFIRMED: "bg-emerald-50 text-emerald-700",
  SOLD: "bg-slate-100 text-slate-600",
  WITHDRAWN: "bg-slate-100 text-slate-400",
  CANCELLED: "bg-slate-100 text-slate-400",
};

const PILL = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium";

export function MarketplaceStatusBadge({ status }: { status: string }) {
  return <span className={cn(PILL, MKT_STYLE[status] ?? MKT_STYLE.SOLD)}>{MKT_STATUS_LABEL[status] ?? status}</span>;
}

const SHIPMENT_STYLE: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SHIPPED: "bg-amber-50 text-amber-700",
  RECEIVED: "bg-emerald-50 text-emerald-700",
  DISCREPANCY: "bg-rose-50 text-rose-700",
  CANCELLED: "bg-slate-100 text-slate-400",
};

export function ShipmentBadge({ status }: { status: string }) {
  return <span className={cn(PILL, SHIPMENT_STYLE[status] ?? SHIPMENT_STYLE.DRAFT)}>{SHIPMENT_STATUS_LABEL[status] ?? status}</span>;
}

const CUSTOMER_TYPE_STYLE: Record<string, string> = {
  SELLER: "bg-sky-50 text-sky-700",
  BUYER: "bg-brand-50 text-brand-700",
  BOTH: "bg-violet-50 text-violet-700",
};

export function CustomerTypeBadge({ type }: { type: string }) {
  return <span className={cn(PILL, CUSTOMER_TYPE_STYLE[type] ?? CUSTOMER_TYPE_STYLE.SELLER)}>{CUSTOMER_TYPE_LABEL[type] ?? type}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.SOLD;
  return (
    <span className={cn(PILL, "gap-1.5", s.box)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

const TYPE_STYLE: Record<string, string> = {
  SELF: "bg-brand-50 text-brand-700",
  FRANCHISE: "bg-sky-50 text-sky-700",
  TOOL: "bg-slate-100 text-slate-600",
};

export function TenantTypeBadge({ type }: { type: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide",
        TYPE_STYLE[type] ?? TYPE_STYLE.TOOL
      )}
    >
      {type}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  dark = false,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <div className={cn("text-[11px] font-semibold uppercase tracking-[0.18em]", dark ? "text-console-fg" : "text-brand-600")}>
            {eyebrow}
          </div>
        )}
        <h1 className={cn("text-2xl font-bold tracking-tight", dark ? "text-white" : "text-ink", eyebrow && "mt-1")}>
          {title}
        </h1>
        {subtitle && <p className={cn("mt-0.5 text-sm", dark ? "text-slate-400" : "text-slate-500")}>{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Section({
  title,
  actions,
  children,
  dark = false,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className={cn("text-sm font-bold tracking-tight", dark ? "text-slate-300" : "text-slate-700")}>{title}</h2>
        {actions}
      </div>
      <div
        className={cn(
          dark
            ? "overflow-hidden rounded-2xl border border-console-line bg-console-panel"
            : "overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card"
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  actionHref,
  actionLabel,
}: {
  icon?: string; // kept for call-site compatibility; no longer rendered
  title: string;
  hint?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-slate-50 ring-1 ring-slate-100">
        <PokeBallOutline className="h-8 w-8 text-slate-300" />
      </div>
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {hint && <p className="max-w-xs text-xs text-slate-500">{hint}</p>}
      {actionHref && actionLabel && (
        <Button href={actionHref} size="sm" className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
