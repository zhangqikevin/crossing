import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireStoreUser, tenantScope } from "@/lib/tenant";
import { money, relativeTime } from "@/lib/format";
import { computeInsights, type AgentItem } from "@/lib/agent";
import { cn } from "@/lib/cn";
import { CardThumb } from "@/components/CardThumb";
import { Icon } from "@/components/Icon";
import SalesAgentPanel from "@/components/SalesAgentPanel";
import AssistantChat from "@/components/AssistantChat";

export const dynamic = "force-dynamic";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

// Evolving mascot (Bulbasaur line) keyed to the trainer's level.
const SPRITE = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const EVO = [
  { id: 1, name: "Bulbasaur", from: 1 },
  { id: 2, name: "Ivysaur", from: 5 },
  { id: 3, name: "Venusaur", from: 12 },
];

export default async function WorkbenchPage() {
  const user = await requireStoreUser();
  const scope = tenantScope(user);

  const [recentIn, recentSold, agentItems, announcements, customerCount, soldCount, soldAgg, tradedCount] =
    await Promise.all([
      prisma.inventoryItem.findMany({ where: { ...scope, status: { in: ["IN_STOCK", "LISTED"] } }, include: { card: true }, orderBy: { inAt: "desc" }, take: 6 }),
      prisma.inventoryItem.findMany({ where: { ...scope, status: "SOLD" }, include: { card: true, soldTo: true }, orderBy: { outAt: "desc" }, take: 6 }),
      prisma.inventoryItem.findMany({ where: { ...scope, status: { in: ["IN_STOCK", "LISTED"] } }, include: { card: true } }),
      prisma.announcement.findMany({ where: { active: true }, orderBy: { createdAt: "desc" }, take: 4 }),
      prisma.customer.count({ where: scope }),
      prisma.inventoryItem.count({ where: { ...scope, status: "SOLD" } }),
      prisma.inventoryItem.aggregate({ where: { ...scope, status: "SOLD" }, _sum: { soldPrice: true, buyPrice: true } }),
      prisma.acquisition.count({ where: scope }),
    ]);

  const insights = computeInsights(agentItems as unknown as AgentItem[]);
  const firstName = user.name.split(/[（(]/)[0].trim();
  const stockValue = agentItems.reduce((s, it) => s + (it.suggestedRetail ?? 0), 0);
  const cost = agentItems.reduce((s, it) => s + it.buyPrice, 0);
  const profit = (soldAgg._sum.soldPrice ?? 0) - (soldAgg._sum.buyPrice ?? 0);

  // Gamification: level + XP from total cards traded; mascot evolves with level.
  const cardsTraded = tradedCount;
  const level = Math.max(1, Math.floor(cardsTraded / 20) + 1);
  const xpInLevel = cardsTraded % 20;
  const xpPct = Math.round((xpInLevel / 20) * 100);
  const stageIdx = level >= 12 ? 2 : level >= 5 ? 1 : 0;
  const tiers = ["Rookie", "Trainer", "Ace Trainer", "Veteran", "Pro Trainer", "Champion"];
  const rank = tiers[Math.min(tiers.length - 1, Math.floor(level / 3))];
  const initials = user.name.replace(/[（(].*$/, "").trim().slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      {/* ── Rich header: trainer profile · XP gauge · treasury ── */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Trainer profile */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="relative shrink-0">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-lg font-bold text-white ring-2 ring-amber-400/60">
                {initials}
              </div>
              <span className="absolute -bottom-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-amber-950 ring-2 ring-white">
                {level}
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-400">{greeting()}</div>
              <div className="truncate text-base font-bold tracking-tight text-ink">{firstName}</div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">★ {rank}</span>
                <span className="truncate text-[11px] text-slate-400">{user.tenantName}</span>
              </div>
            </div>
          </div>

          <div className="mt-auto pt-5">
            <div className="flex justify-between text-[11px] font-medium text-slate-400">
              <span>Level {level}</span>
              <span>{cardsTraded} cards traded</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-amber-400" style={{ width: `${xpPct}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
              <TrendStat label="Profit" value={money(profit)} up={profit >= 0} />
              <TrendStat label="Volume" value={money(stockValue)} />
              <TrendStat label="Sold" value={String(soldCount)} />
            </div>
          </div>
        </div>

        {/* XP gauge + evolving mascot */}
        <LevelGauge level={level} xpPct={xpPct} stageIdx={stageIdx} />

        {/* Treasury (dark) */}
        <div className="flex flex-col rounded-2xl bg-gradient-to-br from-[#17171c] to-[#24222b] p-5 text-white shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-white/45">Store treasury</span>
            <Icon name="layers" className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-bold tabular-nums">{money(stockValue)}</div>
          <div className="mt-0.5 text-xs text-white/45">estimated retail value · {agentItems.length} cards</div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Profit</div>
              <div className={cn("mt-0.5 inline-flex items-center gap-0.5 text-lg font-bold tabular-nums", profit >= 0 ? "text-emerald-400" : "text-rose-400")}>
                <span className="text-[10px]">{profit >= 0 ? "▲" : "▼"}</span>
                {money(Math.abs(profit))}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/40">Cost basis</div>
              <div className="mt-0.5 text-lg font-bold tabular-nums text-white">{money(cost)}</div>
            </div>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
            <Link href="/lookup" className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2 text-sm font-bold text-amber-950 transition-colors hover:bg-amber-300">
              <Icon name="lookup" className="h-4 w-4" /> Intake
            </Link>
            <Link href="/inventory" className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/15">
              <Icon name="inventory" className="h-4 w-4" /> Inventory
            </Link>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ActionCard href="/lookup" icon="lookup" label="Price Lookup" hint="Quote a cert # & intake" />
        <ActionCard href="/agent" icon="sparkle" label="Crossing AI Agent" hint="Ask the AI anything" accent />
        <ActionCard href="/customers" icon="customers" label="Customers" hint="Buyers & sellers" />
        <ActionCard href="/marketplace" icon="marketplace" label="Marketplace" hint="Shared supply" />
      </div>

      {/* Agent + chat */}
      <div className="grid items-stretch gap-5 lg:grid-cols-[1.4fr_1fr]">
        <SalesAgentPanel insights={insights} />
        <AssistantChat />
      </div>

      {/* Recently inbound / sold */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Recently inbound" icon="inbound">
          <RecentList rows={recentIn} kind="in" />
        </Panel>
        <Panel title="Recently sold" icon="sales">
          <RecentList rows={recentSold} kind="sold" />
        </Panel>
      </div>

      {/* Announcements */}
      <Panel title="Announcements from Crossing" icon="megaphone">
        {announcements.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-slate-400">No announcements</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {announcements.map((a) => (
              <li key={a.id} className="flex gap-3 px-4 py-3">
                <span className={cn("mt-0.5 h-fit rounded-full px-2 py-0.5 text-[11px] font-semibold", a.level === "IMPORTANT" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600")}>
                  {a.level === "IMPORTANT" ? "Important" : "Info"}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink">{a.title}</div>
                  <div className="whitespace-pre-line text-xs text-slate-500">{a.body}</div>
                </div>
                <span className="ml-auto shrink-0 text-xs text-slate-400">{relativeTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

// ───────────────────────────── pieces ─────────────────────────────

function LevelGauge({ level, xpPct, stageIdx }: { level: number; xpPct: number; stageIdx: number }) {
  const r = 54;
  const C = 2 * Math.PI * r;
  const dash = (xpPct / 100) * C;
  const mascot = EVO[stageIdx];
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card">
      <div className="relative grid h-[7.5rem] w-[7.5rem] place-items-center">
        <svg width="120" height="120" viewBox="0 0 120 120" className="-rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="#f1f5f9" strokeWidth="8" />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${C}`}
          />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SPRITE(mascot.id)} alt={mascot.name} className="absolute h-[4.5rem] w-[4.5rem] object-contain drop-shadow" />
        <span className="absolute -right-1 top-0 rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
          Lv {level}
        </span>
      </div>
      <div className="-mt-1 rounded-full bg-slate-900 px-3 py-1 text-sm font-bold text-white">{mascot.name}</div>
      <div className="mt-1 text-xs text-slate-400">{xpPct}% to next level</div>

      <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3">
        {EVO.map((e, i) => (
          <div key={e.id} className="flex items-center gap-1.5">
            <div className="flex flex-col items-center">
              <div className={cn("grid h-9 w-9 place-items-center rounded-full ring-1", i === stageIdx ? "bg-amber-50 ring-amber-300" : "bg-slate-50 ring-slate-200 opacity-60")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={SPRITE(e.id)} alt={e.name} className="h-7 w-7 object-contain" />
              </div>
              <span className="mt-0.5 text-[10px] font-medium text-slate-400">Lv {e.from}</span>
            </div>
            {i < EVO.length - 1 && <span className="text-xs text-slate-300">→</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function TrendStat({ label, value, up }: { label: string; value: string; up?: boolean }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className={cn("mt-0.5 inline-flex items-center gap-0.5 text-sm font-bold tabular-nums", up === true ? "text-emerald-600" : up === false ? "text-rose-600" : "text-ink")}>
        {up !== undefined && <span className="text-[9px]">{up ? "▲" : "▼"}</span>}
        {value}
      </div>
    </div>
  );
}

function ActionCard({ href, icon, label, hint, accent = false }: { href: string; icon: string; label: string; hint: string; accent?: boolean }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-card-hover"
    >
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-105", accent ? "bg-amber-400 text-white" : "bg-slate-900 text-white")}>
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold tracking-tight text-ink">{label}</div>
        <div className="truncate text-xs text-slate-400">{hint}</div>
      </div>
      <span className="text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:text-slate-500">→</span>
    </Link>
  );
}

function Panel({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-900 text-white">
          <Icon name={icon} className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-bold tracking-tight text-ink">{title}</h2>
      </div>
      {children}
    </div>
  );
}

type Row = {
  id: string;
  cardId: string | null;
  certNumber: string;
  suggestedRetail: number | null;
  soldPrice?: number | null;
  inAt: Date;
  outAt?: Date | null;
  card: { name: string; gradingCompany: string; gradeNumber: string; imageUrl: string | null } | null;
  soldTo?: { name: string } | null;
};

function RecentList({ rows, kind }: { rows: Row[]; kind: "in" | "sold" }) {
  if (rows.length === 0) {
    return <p className="px-4 py-10 text-center text-sm text-slate-400">{kind === "in" ? "No inbound cards yet" : "No sales yet"}</p>;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {rows.map((r) => {
        const inner = (
          <>
            <CardThumb src={r.card?.imageUrl} alt={r.card?.name} className="h-14 w-10 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">{r.card?.name ?? "(card not cached)"}</div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {r.card ? `${r.card.gradingCompany} ${r.card.gradeNumber}` : "—"}
                </span>
                <span>{relativeTime(kind === "in" ? r.inAt : r.outAt ?? r.inAt)}</span>
              </div>
            </div>
            <div className="text-right">
              <div className={cn("text-sm font-bold tabular-nums", kind === "sold" ? "text-emerald-600" : "text-ink")}>
                {money(kind === "in" ? r.suggestedRetail : r.soldPrice)}
              </div>
              <div className="text-[11px] text-slate-400">{kind === "in" ? "retail" : r.soldTo?.name ?? "sold"}</div>
            </div>
          </>
        );
        const cls = "flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50";
        return (
          <li key={r.id}>
            {r.cardId ? (
              <Link href={`/cards/${r.cardId}`} className={cls}>
                {inner}
              </Link>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
