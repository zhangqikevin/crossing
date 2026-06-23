import { cn } from "@/lib/cn";

// Server-safe table primitives.
// - Default (no maxHeight): the table flows with the page — full width, the page
//   scrolls naturally, only horizontal overflow scrolls on narrow screens. The
//   header is NOT pinned (no inner scroll region to pin against).
// - With maxHeight (e.g. "max-h-[70vh]"): the wrapper becomes an inner scroll
//   region and the sticky header pins to its top.

export function Table({
  stickyHeader = true,
  maxHeight,
  className,
  children,
}: {
  stickyHeader?: boolean;
  maxHeight?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const scrolls = !!maxHeight;
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white shadow-card",
        scrolls ? cn("overflow-auto", maxHeight) : "overflow-x-auto"
      )}
    >
      <table data-sticky={stickyHeader && scrolls ? "" : undefined} className={cn("w-full border-collapse text-sm", className)}>
        {children}
      </table>
    </div>
  );
}

export function THead({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <thead
      className={cn(
        "sticky top-0 z-10 bg-slate-50/95 backdrop-blur [tr]:border-0",
        className
      )}
    >
      {children}
    </thead>
  );
}

export function TH({
  align = "left",
  className,
  children,
  ...rest
}: { align?: "left" | "right" | "center" } & React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "whitespace-nowrap border-b border-slate-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500",
        align === "right" && "text-right",
        align === "center" && "text-center",
        align === "left" && "text-left",
        className
      )}
      {...rest}
    >
      {children}
    </th>
  );
}

export function TBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <tbody className={cn("divide-y divide-slate-100", className)}>{children}</tbody>;
}

export function TR({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={cn("transition-colors hover:bg-slate-50/70", className)} {...rest}>
      {children}
    </tr>
  );
}

export function TD({
  align = "left",
  className,
  children,
  ...rest
}: { align?: "left" | "right" | "center" } & React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "px-4 py-2.5 align-middle text-slate-700",
        align === "right" && "text-right tabular-nums",
        align === "center" && "text-center",
        className
      )}
      {...rest}
    >
      {children}
    </td>
  );
}

// In-table empty row (use inside TBody with a full-width colSpan).
export function TableEmpty({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-14 text-center text-sm text-slate-400">
        {children}
      </td>
    </tr>
  );
}
