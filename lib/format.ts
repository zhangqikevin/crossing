export function money(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function num(n: number | null | undefined): string {
  if (n == null) return "—";
  return n.toLocaleString("en-US");
}

export const STATUS_LABEL: Record<string, string> = {
  IN_STOCK: "In stock",
  LISTED: "Listed",
  SOLD: "Sold",
  IN_TRANSIT: "In transit",
  RESERVED: "Reserved",
};

export const MKT_STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Active",
  RESERVED: "Reserved",
  SOLD: "Sold",
  WITHDRAWN: "Withdrawn",
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
};

// 涨跌幅显示（null → 空串，由调用方决定是否渲染）
export function pctDelta(p: number | null | undefined): string {
  if (p == null || !Number.isFinite(p)) return "";
  return `${p >= 0 ? "+" : ""}${p.toFixed(1)}%`;
}

export const SCOPE_LABEL: Record<string, string> = {
  STORE_ONLY: "Store only",
  AGGREGATE: "Aggregated",
  MARKETPLACE: "Marketplace",
};

export const SHIPMENT_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft",
  SHIPPED: "Shipped",
  RECEIVED: "Received",
  DISCREPANCY: "Discrepancy",
  CANCELLED: "Cancelled",
};

export const LINE_STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  RECEIVED: "Received",
  MISSING: "Missing",
  DAMAGED: "Damaged",
};

export const CUSTOMER_TYPE_LABEL: Record<string, string> = {
  SELLER: "Seller",
  BUYER: "Buyer",
  BOTH: "Buyer & Seller",
};

export const ANNOUNCE_LEVEL_LABEL: Record<string, string> = {
  INFO: "Info",
  IMPORTANT: "Important",
};

export function relativeTime(d: Date | string): string {
  const t = typeof d === "string" ? new Date(d).getTime() : d.getTime();
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const dd = Math.floor(h / 24);
  if (dd < 30) return `${dd}d ago`;
  const mo = Math.floor(dd / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}

export function formatDate(d: Date | string): string {
  const dt = typeof d === "string" ? new Date(d) : d;
  return dt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
