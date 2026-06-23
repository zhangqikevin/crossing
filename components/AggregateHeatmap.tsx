"use client";

import { money } from "@/lib/format";
import { EmptyState } from "@/components/ui";
import { CardSearchFilter, useCardFilter } from "@/components/CardSearchFilter";

export type AggCard = {
  key: string;
  name: string;
  certNumber: string | null;
  grade: string;
  gradingCompany: string | null;
  gradeNumber: string | null;
  category: string | null;
  brand: string | null;
  year: number | null;
  subject: string | null;
  variety: string | null;
  count: number;
  retail: number;
};

const RAMP = ["#ede9fe", "#ddd6fe", "#c4b5fd", "#a78bfa", "#8b5cf6"];
function heatColor(count: number, max: number): string {
  if (max <= 0) return RAMP[0];
  const idx = Math.floor((count / max) * RAMP.length);
  return RAMP[Math.max(0, Math.min(RAMP.length - 1, idx))];
}

export default function AggregateHeatmap({ cards, maxCount }: { cards: AggCard[]; maxCount: number }) {
  const { q, setQ, selected, setFacet, facets, filtered, active, clear } = useCardFilter(cards);

  return (
    <div className="p-4">
      <CardSearchFilter
        q={q}
        onSearch={setQ}
        facets={facets}
        selected={selected}
        onFacet={setFacet}
        active={active}
        onClear={clear}
        count={filtered.length === cards.length ? `${cards.length} cards` : `${filtered.length} of ${cards.length} cards`}
      />
      {filtered.length === 0 ? (
        <EmptyState title="No cards match your filters" hint="Adjust the search or filters above." />
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((c) => (
            <div
              key={c.key}
              title={`${c.name} · ${c.grade} · In stock ${c.count} · Est. retail ${money(c.retail)}`}
              className="rounded-xl p-3 ring-1 ring-slate-900/5"
              style={{ backgroundColor: heatColor(c.count, maxCount) }}
            >
              <div className="truncate text-xs font-medium text-slate-800">{c.name}</div>
              <div className="mt-0.5 text-[11px] text-slate-600">{c.grade}</div>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-2xl font-semibold tabular-nums text-slate-900">{c.count}</span>
                <span className="text-[11px] tabular-nums text-slate-600">{money(c.retail)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
