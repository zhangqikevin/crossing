"use client";

import { useEffect, useMemo, useRef, useState } from "react";

// 轻量响应式价格走势图（无第三方依赖）。Alt 价格时间序列 → 面积+折线，
// 悬停显示日期与价格。Crossing 靛蓝配色，干净克制（"desk"，非像素风）。

export type ChartPoint = { date: string; value: number };

const BRAND = "#4f46e5";
const BRAND_SOFT = "#6366f1";

function fmtMoney(n: number): string {
  return "$" + n.toLocaleString("en-US", { maximumFractionDigits: n < 50 ? 2 : 0 });
}
function fmtDate(ts: number, withYear = true): string {
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric", ...(withYear ? { year: "2-digit" } : {}) });
}

export function PriceChart({ points, height = 260 }: { points: ChartPoint[]; height?: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w) setWidth(Math.max(280, Math.floor(w)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = useMemo(
    () =>
      points
        .filter((p) => Number.isFinite(p.value))
        .map((p) => ({ t: new Date(p.date + "T00:00:00").getTime(), v: p.value }))
        .filter((p) => Number.isFinite(p.t))
        .sort((a, b) => a.t - b.t),
    [points]
  );

  const pad = { t: 14, r: 14, b: 26, l: 52 };
  const innerW = Math.max(1, width - pad.l - pad.r);
  const innerH = Math.max(1, height - pad.t - pad.b);

  const geom = useMemo(() => {
    if (data.length < 2) return null;
    const tMin = data[0].t,
      tMax = data[data.length - 1].t;
    const vals = data.map((d) => d.v);
    let vMin = Math.min(...vals),
      vMax = Math.max(...vals);
    if (vMin === vMax) {
      vMin *= 0.95;
      vMax *= 1.05;
    } else {
      const span = vMax - vMin;
      vMin = Math.max(0, vMin - span * 0.08);
      vMax = vMax + span * 0.08;
    }
    const x = (t: number) => pad.l + ((t - tMin) / (tMax - tMin || 1)) * innerW;
    const y = (v: number) => pad.t + innerH - ((v - vMin) / (vMax - vMin || 1)) * innerH;
    const linePts = data.map((d) => `${x(d.t).toFixed(1)},${y(d.v).toFixed(1)}`);
    const linePath = "M" + linePts.join("L");
    const areaPath = `${linePath}L${x(tMax).toFixed(1)},${(pad.t + innerH).toFixed(1)}L${x(tMin).toFixed(1)},${(
      pad.t + innerH
    ).toFixed(1)}Z`;
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ v: vMin + (vMax - vMin) * (1 - f), yy: pad.t + innerH * f }));
    const xTicks = [0, 0.5, 1].map((f) => ({ t: tMin + (tMax - tMin) * f, xx: pad.l + innerW * f }));
    return { tMin, tMax, vMin, vMax, x, y, linePath, areaPath, yTicks, xTicks };
  }, [data, innerW, innerH, pad.l, pad.r, pad.t, pad.b]);

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!geom) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    let best = 0,
      bestD = Infinity;
    for (let i = 0; i < data.length; i++) {
      const d = Math.abs(geom.x(data[i].t) - mx);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    setHover(best);
  }

  if (data.length < 2 || !geom) {
    return (
      <div className="grid h-40 place-items-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
        Not enough price history to chart.
      </div>
    );
  }

  const hp = hover != null ? data[hover] : null;
  const hx = hp ? geom.x(hp.t) : 0;
  const hy = hp ? geom.y(hp.v) : 0;
  const tipLeft = Math.min(Math.max(hx, 60), width - 60);

  return (
    <div ref={wrapRef} className="relative w-full">
      <svg
        width={width}
        height={height}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        className="block"
        role="img"
        aria-label="Alt value price trend"
      >
        <defs>
          <linearGradient id="pcArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={BRAND_SOFT} stopOpacity="0.22" />
            <stop offset="100%" stopColor={BRAND_SOFT} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* gridlines + y labels */}
        {geom.yTicks.map((tk, i) => (
          <g key={i}>
            <line x1={pad.l} y1={tk.yy} x2={width - pad.r} y2={tk.yy} stroke="#eef2f6" strokeWidth={1} />
            <text x={pad.l - 8} y={tk.yy + 3} textAnchor="end" className="fill-slate-400" fontSize={10}>
              {fmtMoney(tk.v)}
            </text>
          </g>
        ))}

        {/* x labels */}
        {geom.xTicks.map((tk, i) => (
          <text
            key={i}
            x={tk.xx}
            y={height - 8}
            textAnchor={i === 0 ? "start" : i === geom.xTicks.length - 1 ? "end" : "middle"}
            className="fill-slate-400"
            fontSize={10}
          >
            {fmtDate(tk.t)}
          </text>
        ))}

        <path d={geom.areaPath} fill="url(#pcArea)" />
        <path d={geom.linePath} fill="none" stroke={BRAND} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* hover guide */}
        {hp && (
          <g>
            <line x1={hx} y1={pad.t} x2={hx} y2={pad.t + innerH} stroke="#cbd5e1" strokeWidth={1} strokeDasharray="4 4" />
            <circle cx={hx} cy={hy} r={4} fill={BRAND} stroke="#fff" strokeWidth={2} />
          </g>
        )}
      </svg>

      {hp && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center shadow-card"
          style={{ left: tipLeft, top: 0 }}
        >
          <div className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{fmtDate(hp.t)}</div>
          <div className="text-sm font-semibold tabular-nums text-ink">{fmtMoney(hp.v)}</div>
        </div>
      )}
    </div>
  );
}
