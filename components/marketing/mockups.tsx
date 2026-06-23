import { cn } from "@/lib/cn";
import { Icon } from "@/components/Icon";
import { PokeBall } from "@/components/PokeBall";
import { GlassPanel, WindowBar, Tag } from "@/components/marketing/primitives";
import { MKT_CARDS, cardArt, cardArtHi, cardById, type MktCard } from "@/components/marketing/cards";

const slugArt = (slug: string) => `https://images.pokemontcg.io/${slug}.png`;

// ──────────────────────────────────────────────────────────────────────────
// Static marketing mockups — premium dark "dealer terminal" UI. No live data.
// ──────────────────────────────────────────────────────────────────────────

// Holographic graded-card slab (gold frame) showing a real graded card face.
export function GradedSlab({
  name = "Charizard",
  set = "1999 Base Set · #4",
  grade = "PSA 10",
  pop = "POP 1,212",
  value = "$14,200",
  delta = "+5.2%",
  image,
  className,
}: {
  name?: string;
  set?: string;
  grade?: string;
  pop?: string;
  value?: string;
  delta?: string;
  image?: string;
  className?: string;
}) {
  return (
    <div className={cn("w-44 rounded-[18px] bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-300 p-2.5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] ring-1 ring-amber-200/60", className)}>
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-extrabold tracking-tight text-amber-950">{name}</span>
        <span className="text-amber-950/70">✦</span>
      </div>
      <div className="relative mt-1.5 h-28 overflow-hidden rounded-md bg-slate-950 ring-2 ring-amber-300">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={name} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top" />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400">
            <PokeBall className="h-16 w-16 drop-shadow-[0_4px_14px_rgba(0,0,0,0.4)]" />
          </div>
        )}
        <div
          className="animate-holo pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
          style={{ backgroundImage: "linear-gradient(115deg, transparent 35%, rgba(255,255,255,.85) 48%, transparent 62%)" }}
        />
        <div className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white ring-1 ring-white/15 backdrop-blur">
          {grade}
        </div>
      </div>
      <div className="mt-1.5 flex items-center justify-between px-0.5">
        <span className="text-[9px] font-semibold text-amber-950/70">{set}</span>
        <span className="text-[9px] font-bold text-amber-950/80">{pop}</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between rounded-md bg-amber-950 px-2 py-1.5">
        <span className="text-[9px] uppercase tracking-wide text-amber-200/70">Market value</span>
        <span className="flex items-baseline gap-1">
          <span className="text-[13px] font-bold text-white">{value}</span>
          <span className="rounded-full bg-emerald-400/15 px-1 py-0.5 text-[9px] font-medium text-emerald-300">▲ {delta}</span>
        </span>
      </div>
    </div>
  );
}

function PriceTile({ label, value, accent, sub }: { label: string; value: string; accent?: "gold" | "emerald" | "cyan"; sub?: string }) {
  const valCls = accent === "gold" ? "text-amber-300" : accent === "emerald" ? "text-emerald-300" : accent === "cyan" ? "text-cyan-300" : "text-white";
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</div>
      <div className={cn("mt-1 text-lg font-bold tracking-tight tabular-nums", valCls)}>{value}</div>
      {sub && <div className="text-[10px] text-slate-500">{sub}</div>}
    </div>
  );
}

// Hero composite — the buy desk: cert scan → pricing → KPI strip.
export function HeroDashboard() {
  return (
    <div className="relative">
      <GlassPanel className="w-full max-w-[540px]">
        <WindowBar label="Crossing · Buy Desk" live />
        <div className="space-y-3 p-4">
          {/* cert scan field */}
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-500/15 text-brand-300 ring-1 ring-inset ring-brand-400/20">
              <Icon name="lookup" className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">Scan PSA cert #</div>
              <div className="font-mono text-sm text-white">92014577</div>
            </div>
            <span className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white">Scan</span>
          </div>

          {/* identified card */}
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <GradedSlab image={cardArtHi(cardById("zard"))} className="w-20 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white">1999 Pokémon Base Set</div>
              <div className="text-sm text-slate-300">Charizard · #4 Holo</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Tag tone="gold">PSA 9 · MINT</Tag>
                <Tag tone="cyan">POP 1,212</Tag>
                <Tag tone="emerald">Liquid</Tag>
              </div>
            </div>
          </div>

          {/* pricing grid */}
          <div className="grid grid-cols-2 gap-2">
            <PriceTile label="Market reference" value="$14,200" />
            <PriceTile label="POP (PSA 9)" value="1,212" sub="3,940 across all grades" />
            <PriceTile label="Suggested buy" value="$9,950" accent="gold" sub="70% of market" />
            <PriceTile label="Suggested retail" value="$13,500" />
          </div>

          {/* kpi strip */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
            <div>
              <div className="text-[10px] uppercase tracking-wide text-slate-500">Inventory value</div>
              <div className="text-sm font-bold text-white tabular-nums">$128.4k</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wide text-slate-500">Gross margin</div>
              <div className="text-sm font-bold text-emerald-300 tabular-nums">34.2%</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wide text-slate-500">Marketplace</div>
              <div className="text-sm font-bold text-cyan-300 tabular-nums">1,840</div>
            </div>
          </div>
        </div>
      </GlassPanel>

      {/* floating accent badge */}
      <div className="absolute -right-4 -top-4 hidden rotate-3 rounded-2xl border border-white/10 bg-slate-900/90 px-3.5 py-2.5 shadow-2xl backdrop-blur sm:block">
        <div className="text-[10px] uppercase tracking-wide text-slate-500">Inventory turnover</div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-bold text-white">4.8×</span>
          <span className="text-xs font-semibold text-emerald-300">▲ +18%</span>
        </div>
      </div>
    </div>
  );
}

// B2B dealer-network graphic — the showpiece.
const SHOPS = [
  { x: 470, y: 215, label: "Vegas Cards" },
  { x: 388, y: 350, label: "Downtown TCG" },
  { x: 212, y: 350, label: "Eastside Collect." },
  { x: 130, y: 215, label: "Sunrise Cards" },
  { x: 212, y: 80, label: "Cardboard Kings" },
  { x: 388, y: 80, label: "Mint Condition" },
];

export function NetworkGraphic() {
  const cx = 300;
  const cy = 215;
  return (
    <GlassPanel className="w-full overflow-hidden">
      <WindowBar label="Crossing · Dealer Network" live />
      <div className="relative">
        <svg viewBox="0 0 600 430" className="w-full" role="img" aria-label="Dealer network connecting participating card shops through shared inventory">
          <defs>
            <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
            <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.2" />
            </filter>
          </defs>

          {/* hub ambient glow */}
          <circle cx={cx} cy={cy} r="130" fill="url(#hubGlow)" className="animate-glow" />

          {/* edges */}
          {SHOPS.map((s, i) => (
            <g key={i}>
              <line x1={cx} y1={cy} x2={s.x} y2={s.y} stroke="#22d3ee" strokeOpacity="0.18" strokeWidth="6" filter="url(#soft)" />
              <line x1={cx} y1={cy} x2={s.x} y2={s.y} stroke="#818cf8" strokeOpacity="0.35" strokeWidth="1.4" />
              <line
                x1={cx}
                y1={cy}
                x2={s.x}
                y2={s.y}
                stroke="#67e8f9"
                strokeWidth="1.6"
                strokeDasharray="4 14"
                strokeLinecap="round"
                className="animate-flow"
                style={{ animationDelay: `${i * 0.4}s` }}
              />
            </g>
          ))}

          {/* shop nodes */}
          {SHOPS.map((s, i) => (
            <g key={`n${i}`}>
              <circle cx={s.x} cy={s.y} r="24" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
              <circle cx={s.x} cy={s.y} r="24" fill="none" stroke="#22d3ee" strokeOpacity="0.4" strokeWidth="1" />
              <g transform={`translate(${s.x - 9}, ${s.y - 9})`} stroke="#cbd5e1" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 6h14v10H2z" />
                <path d="M2 6l2-3h10l2 3" />
                <path d="M7 16v-4h4v4" />
              </g>
              <text x={s.x} y={s.y + 40} textAnchor="middle" className="fill-slate-400" fontSize="11" fontWeight="600">
                {s.label}
              </text>
            </g>
          ))}

          {/* central hub */}
          <circle cx={cx} cy={cy} r="44" fill="#0b1120" stroke="#6366f1" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="44" fill="none" stroke="#a5b4fc" strokeOpacity="0.3" strokeWidth="1" />
          <text x={cx} y={cy - 2} textAnchor="middle" className="fill-white" fontSize="15" fontWeight="800" letterSpacing="-0.3">
            Crossing
          </text>
          <text x={cx} y={cy + 14} textAnchor="middle" className="fill-cyan-300" fontSize="9" fontWeight="600" letterSpacing="1.5">
            DEALER NET
          </text>
        </svg>

        {/* flow legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-2 text-slate-400">
            <span className="h-2 w-2 rounded-full bg-cyan-400" /> Move slow inventory out
          </span>
          <span className="inline-flex items-center gap-2 text-slate-400">
            <span className="h-2 w-2 rounded-full bg-brand-400" /> Source cards in
          </span>
          <span className="inline-flex items-center gap-2 text-slate-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Cross-store liquidity
          </span>
        </div>
      </div>
    </GlassPanel>
  );
}

// Cloud inventory table mock.
const INV_ROWS = [
  { name: "1999 Base Set Charizard #4", grade: "PSA 10", cert: "9201…", cost: "$9,950", retail: "$13,500", status: "In stock", tone: "emerald", age: "12d", slug: "base1/4" },
  { name: "2000 Neo Genesis Lugia #9", grade: "PSA 10", cert: "5567…", cost: "$6,800", retail: "$9,200", status: "Listed", tone: "gold", age: "41d", slug: "neo1/9" },
  { name: "2002 Neo Destiny Shining Charizard", grade: "PSA 9", cert: "7741…", cost: "$4,300", retail: "$6,200", status: "In stock", tone: "emerald", age: "5d", slug: "neo4/107" },
  { name: "1999 Base Set Blastoise #2", grade: "PSA 9", cert: "6620…", cost: "$1,250", retail: "$1,850", status: "Reserved", tone: "cyan", age: "28d", slug: "base1/2" },
  { name: "2000 Team Rocket Dark Raichu #83", grade: "PSA 10", cert: "8830…", cost: "$820", retail: "$1,250", status: "Aging 90d+", tone: "rose", age: "103d", slug: "base5/83" },
] as const;

function statusCls(tone: string) {
  return tone === "gold"
    ? "bg-amber-500/10 text-amber-300 ring-amber-400/20"
    : tone === "cyan"
    ? "bg-cyan-500/10 text-cyan-300 ring-cyan-400/20"
    : tone === "rose"
    ? "bg-rose-500/10 text-rose-300 ring-rose-400/20"
    : "bg-emerald-500/10 text-emerald-300 ring-emerald-400/20";
}

export function InventoryMock() {
  return (
    <GlassPanel className="w-full overflow-hidden">
      <WindowBar label="Crossing · Cloud Inventory" />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.1em] text-slate-500">
              <th className="px-4 py-2.5 font-semibold">Card</th>
              <th className="px-3 py-2.5 font-semibold">Grade</th>
              <th className="hidden px-3 py-2.5 font-semibold sm:table-cell">Cert</th>
              <th className="px-3 py-2.5 text-right font-semibold">Cost</th>
              <th className="px-3 py-2.5 text-right font-semibold">Est. retail</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="hidden px-4 py-2.5 text-right font-semibold sm:table-cell">Age</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {INV_ROWS.map((r) => (
              <tr key={r.cert} className="text-slate-300">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={slugArt(r.slug)} alt="" loading="lazy" className="h-9 w-[26px] shrink-0 rounded object-cover ring-1 ring-white/10" />
                    <span className="font-medium text-white">{r.name}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-slate-400">{r.grade}</td>
                <td className="hidden px-3 py-2.5 font-mono text-xs text-slate-500 sm:table-cell">{r.cert}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-400">{r.cost}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-white">{r.retail}</td>
                <td className="px-3 py-2.5">
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", statusCls(r.tone))}>{r.status}</span>
                </td>
                <td className="hidden px-4 py-2.5 text-right tabular-nums text-slate-500 sm:table-cell">{r.age}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-xs">
        <span className="text-slate-400">
          Capital tied up · <span className="font-semibold text-white">$128,420</span> across 412 cards
        </span>
        <span className="text-slate-500">Est. retail $176,900</span>
      </div>
    </GlassPanel>
  );
}

function KpiCard({ label, value, delta, tone }: { label: string; value: string; delta?: string; tone?: "emerald" | "rose" | "cyan" }) {
  const deltaCls = tone === "rose" ? "text-rose-300" : tone === "cyan" ? "text-cyan-300" : "text-emerald-300";
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3">
      <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</div>
      <div className="mt-1 text-xl font-bold tracking-tight tabular-nums text-white">{value}</div>
      {delta && <div className={cn("mt-0.5 text-[11px] font-medium", deltaCls)}>{delta}</div>}
    </div>
  );
}

// Owner dashboard mock — KPI grid + daily GMV bars + leaderboards.
const GMV_BARS = [34, 52, 41, 68, 59, 80, 47, 72, 90, 63];
export function OwnerDashboardMock() {
  return (
    <GlassPanel className="w-full overflow-hidden">
      <WindowBar label="Crossing · Owner Dashboard" />
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <KpiCard label="GMV (30d)" value="$214.8k" delta="▲ +12.4%" />
          <KpiCard label="Gross profit" value="$61.2k" delta="▲ +8.1%" />
          <KpiCard label="Gross margin" value="28.5%" delta="▲ +1.6pt" />
          <KpiCard label="Inventory value" value="$128.4k" />
          <KpiCard label="Sell-through" value="62%" delta="▲ +5pt" tone="cyan" />
          <KpiCard label="Aging 90d+" value="7%" delta="▼ -3pt" tone="emerald" />
        </div>

        <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
          {/* daily gmv */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <div className="mb-2 text-[11px] font-semibold text-slate-400">Daily GMV · 10 days</div>
            <div className="flex h-24 items-end gap-1.5">
              {GMV_BARS.map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-brand-600 to-brand-400" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          {/* leaderboards */}
          <div className="space-y-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="mb-1.5 text-[11px] font-semibold text-slate-400">Top employees</div>
              {[["Nathan", "34%"], ["Mia", "28%"], ["Leo", "21%"]].map(([n, v]) => (
                <div key={n} className="flex items-center justify-between py-0.5 text-xs">
                  <span className="text-slate-300">{n}</span>
                  <span className="font-semibold tabular-nums text-white">{v}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="mb-1.5 text-[11px] font-semibold text-slate-400">Store performance</div>
              {[["Las Vegas", "$92k"], ["Austin", "$71k"], ["Phoenix", "$51k"]].map(([n, v]) => (
                <div key={n} className="flex items-center justify-between py-0.5 text-xs">
                  <span className="text-slate-300">{n}</span>
                  <span className="font-semibold tabular-nums text-white">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </GlassPanel>
  );
}

// AI counter assistant mock.
const AI_PROMPTS = [
  "What should we offer for this PSA 9?",
  "Is this card liquid enough to buy?",
  "Identify this card from the photo.",
  "Why does POP matter for pricing?",
];
export function AIChatMock() {
  return (
    <GlassPanel className="w-full max-w-[520px] overflow-hidden">
      <WindowBar label="Crossing AI · Counter Assistant" live />
      <div className="space-y-3 p-4">
        {/* user message with photo */}
        <div className="flex justify-end">
          <div className="max-w-[80%] rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2.5 text-sm text-white">
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2 py-1 text-[11px]">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="9" cy="11" r="2" />
                <path d="M21 17l-5-5-9 7" />
              </svg>
              charizard_psa9.jpg
            </div>
            <div>Identify this card from the photo.</div>
          </div>
        </div>
        {/* AI reply */}
        <div className="flex gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white">
            <Icon name="sparkle" className="h-4 w-4" />
          </span>
          <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm leading-relaxed text-slate-200">
            <span className="font-semibold text-white">1999 Base Set Charizard #4 (Holo).</span> PSA 9 comps ~$13–14k · POP 1,212. Liquid market — suggested buy <span className="font-semibold text-amber-300">$9,950</span>, list at <span className="font-semibold text-white">$13,500</span> for ~30% margin.
          </div>
        </div>
        {/* suggested prompts */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {AI_PROMPTS.map((p) => (
            <span key={p} className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-400">
              {p}
            </span>
          ))}
        </div>
        {/* input bar */}
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
          <Icon name="sparkle" className="h-4 w-4 text-brand-300" />
          <span className="flex-1 text-sm text-slate-500">Ask anything about a card…</span>
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="11" r="2" />
            <path d="M21 17l-5-5-9 7" />
          </svg>
        </div>
      </div>
    </GlassPanel>
  );
}

// One framed real card for the showroom marquee.
function MarqueeCard({ c }: { c: MktCard }) {
  return (
    <div className="w-[148px] shrink-0 rounded-xl border border-white/10 bg-slate-900/60 p-2 shadow-xl">
      <div className="relative overflow-hidden rounded-lg bg-slate-950 ring-1 ring-amber-300/25">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cardArt(c)} alt={c.subject} loading="lazy" className="aspect-[2.5/3.5] w-full object-cover object-top" />
        <span className="absolute left-1.5 top-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold text-white ring-1 ring-white/15">{c.grade}</span>
      </div>
      <div className="mt-2 flex items-center justify-between px-0.5">
        <span className="truncate text-[11px] font-semibold text-white">{c.subject}</span>
      </div>
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-bold tabular-nums text-white">{c.value}</span>
        <span className={cn("text-[10px] font-semibold tabular-nums", c.up ? "text-emerald-300" : "text-rose-300")}>
          {c.up ? "▲" : "▼"} {c.delta}
        </span>
      </div>
    </div>
  );
}

// Auto-scrolling display case of real graded cards.
export function CardMarquee({ reverse = false }: { reverse?: boolean }) {
  const list = reverse ? [...MKT_CARDS].reverse() : MKT_CARDS;
  const row = [...list, ...list];
  return (
    <div className="marquee-mask overflow-hidden">
      <div className={cn("flex w-max gap-3", reverse ? "animate-marquee-rev" : "animate-marquee")}>
        {row.map((c, i) => (
          <MarqueeCard key={`${c.id}-${i}`} c={c} />
        ))}
      </div>
    </div>
  );
}

// "Moving on the network right now" — real cards changing hands between shops.
const FEED = [
  { c: cardById("shiny"), route: "Cardboard Kings → Vegas Cards" },
  { c: cardById("lugia"), route: "Sunrise Cards → Downtown TCG" },
  { c: cardById("machamp"), route: "Mint Condition → Eastside Collect." },
  { c: cardById("raichu"), route: "Vegas Cards → Cardboard Kings" },
];
export function NetworkFeed() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {FEED.map(({ c, route }, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cardArt(c)} alt={c.subject} loading="lazy" className="h-16 w-[46px] shrink-0 rounded object-cover object-top ring-1 ring-white/10" />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">{c.subject}</div>
            <div className="text-[11px] text-slate-400">
              {c.grade} · <span className="font-semibold text-white">{c.value}</span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-[11px] text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              <span className="truncate">{route}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
