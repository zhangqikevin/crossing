// 30天涨跌幅徽章。pct == null 时不渲染（单一诚实门）。
export function DeltaBadge({ pct }: { pct: number | null | undefined }) {
  if (pct == null || !Number.isFinite(pct)) return null;
  const up = pct >= 0;
  return (
    <span
      title={`Alt value ${up ? "up" : "down"} over the last 30 days`}
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${up ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
    >
      {up ? "▲" : "▼"} {up ? "+" : ""}
      {pct.toFixed(1)}%
    </span>
  );
}
