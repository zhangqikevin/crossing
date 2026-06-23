import Link from "next/link";
import { CardThumb } from "@/components/CardThumb";
import { DeltaBadge } from "@/components/DeltaBadge";
import { Icon } from "@/components/Icon";
import type { Insight } from "@/lib/agent";

const SEV_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

function kindBadge(it: Insight) {
  if (it.kind === "MOVER") {
    return it.direction === "up"
      ? { label: "Rising", cls: "bg-emerald-50 text-emerald-700" }
      : { label: "Cooling", cls: "bg-rose-50 text-rose-700" };
  }
  return it.kind === "AGING"
    ? { label: "Aging", cls: "bg-amber-50 text-amber-700" }
    : { label: "Star", cls: "bg-brand-50 text-brand-700" };
}

export default function SalesAgentPanel({ insights }: { insights: Insight[] }) {
  const sorted = [...insights].sort(
    (a, b) => (SEV_RANK[a.severity] ?? 9) - (SEV_RANK[b.severity] ?? 9)
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 to-white shadow-card">
      <div className="flex items-center gap-2.5 border-b border-indigo-100/70 px-5 py-3.5">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-900 text-white">
          <Icon name="bolt" className="h-4 w-4" />
        </span>
        <div>
          <div className="text-sm font-bold tracking-tight text-ink">Sales AI Agent</div>
          <div className="text-[11px] text-slate-500">Aging stock · star cards · price movers</div>
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-400">
          <span className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold tabular-nums text-brand-700">
            {insights.length} insight{insights.length === 1 ? "" : "s"}
          </span>
        </span>
      </div>

      {sorted.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-slate-500">
          All clear — no aging stock or standout cards need attention right now.
        </p>
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-2">
          {sorted.map((it, i) => {
            const b = kindBadge(it);
            return (
              <Link
                key={i}
                href={it.cardId ? `/cards/${it.cardId}` : it.actionHref}
                className="group relative flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card-hover"
              >
                {it.severity === "high" && (
                  <span className="absolute left-0 top-3 bottom-3 w-0.5 rounded-full bg-danger" />
                )}
                <CardThumb src={it.imageUrl} alt={it.name} className="h-16 w-11" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${b.cls}`}>{b.label}</span>
                    {it.changePct != null && <DeltaBadge pct={it.changePct} />}
                    <span className="ml-auto text-xs tabular-nums text-slate-500">{it.metric}</span>
                  </div>
                  <div className="mt-1 truncate text-sm font-medium text-ink">{it.name}</div>
                  <div className="truncate text-xs text-slate-500">{it.reason}</div>
                  <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                    {it.action}
                    <span className="transition-transform group-hover:translate-x-0.5">→</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
