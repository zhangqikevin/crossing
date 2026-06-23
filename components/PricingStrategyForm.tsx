"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { computeQuote, type TenantStrategy } from "@/lib/pricing";
import { money } from "@/lib/format";
import { updateStrategy } from "@/lib/actions/strategy";
import { Card, Button, Input, TBody, TR, TD } from "@/components/ui";
import { cn } from "@/lib/cn";

type Tier = { maxValue: number; factor: number };
export type SavedStrategy = { mode: string; buyDiscountPct: number; tieredDiscounts: Tier[] };

const MODES = [
  { key: "AGGRESSIVE", label: "Aggressive" },
  { key: "NEUTRAL", label: "Neutral" },
  { key: "CONSERVATIVE", label: "Conservative" },
];
const SAMPLE_REFS = [50, 150, 500, 2000];

export default function PricingStrategyForm({ saved }: { saved: SavedStrategy }) {
  const router = useRouter();
  const [mode, setMode] = useState(saved.mode);
  const [pct, setPct] = useState(String(saved.buyDiscountPct));
  const [tiers, setTiers] = useState<Tier[]>(saved.tieredDiscounts);
  const [customRef, setCustomRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const buyDiscountPct = parseFloat(pct);

  const valid = useMemo(() => {
    if (!Number.isFinite(buyDiscountPct) || buyDiscountPct < 0.5 || buyDiscountPct > 1) return false;
    if (tiers.length > 8) return false;
    const caps = new Set<number>();
    for (const t of tiers) {
      if (!Number.isFinite(t.maxValue) || t.maxValue < 1) return false;
      if (!Number.isFinite(t.factor) || t.factor < 0.01 || t.factor > 1) return false;
      if (caps.has(t.maxValue)) return false;
      caps.add(t.maxValue);
    }
    return true;
  }, [buyDiscountPct, tiers]);

  const draft: TenantStrategy = {
    mode,
    buyDiscountPct: Number.isFinite(buyDiscountPct) ? buyDiscountPct : saved.buyDiscountPct,
    tieredDiscounts: [...tiers].sort((a, b) => a.maxValue - b.maxValue),
  };
  const savedStrategy: TenantStrategy = { mode: saved.mode, buyDiscountPct: saved.buyDiscountPct, tieredDiscounts: saved.tieredDiscounts };

  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedStrategy);

  const refs = [...SAMPLE_REFS];
  const cr = parseFloat(customRef);
  if (Number.isFinite(cr) && cr > 0 && !refs.includes(cr)) refs.push(cr);

  function setTier(i: number, patch: Partial<Tier>) {
    setTiers((t) => t.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
    setDone(false);
  }

  async function save() {
    setBusy(true);
    setErr(null);
    const res = await updateStrategy({ mode, buyDiscountPct, tiers });
    setBusy(false);
    if (res.ok) {
      setDone(true);
      router.refresh();
    } else setErr(res.error);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Editor */}
      <div className="space-y-5 lg:col-span-2">
        <Card>
          <div className="text-sm font-semibold text-slate-700">Strategy</div>

          <div className="mt-3 text-xs font-medium text-slate-500">Mode</div>
          <div className="mt-1 inline-flex gap-1 rounded-xl bg-slate-100 p-1 text-sm">
            {MODES.map((m) => (
              <button
                key={m.key}
                onClick={() => { setMode(m.key); setDone(false); }}
                className={cn(
                  "rounded-lg px-3 py-1.5 font-medium transition-colors",
                  mode === m.key ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <div className="text-xs font-medium text-slate-500">Base discount factor (0.5–1.0)</div>
            <Input
              value={pct}
              onChange={(e) => { setPct(e.target.value); setDone(false); }}
              inputMode="decimal"
              className="mt-1 w-28 tabular-nums"
            />
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-slate-700">Tier discounts</div>
            <span className="text-xs text-slate-400">ref price ≤ → buy factor</span>
          </div>
          <div className="mt-3 space-y-2">
            {tiers.map((t, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-xs text-slate-400">≤ $</span>
                <Input
                  value={String(t.maxValue)}
                  onChange={(e) => setTier(i, { maxValue: parseFloat(e.target.value) })}
                  inputMode="decimal"
                  className="w-28 tabular-nums"
                />
                <span className="text-xs text-slate-400">× factor</span>
                <Input
                  value={String(t.factor)}
                  onChange={(e) => setTier(i, { factor: parseFloat(e.target.value) })}
                  inputMode="decimal"
                  className="w-20 tabular-nums"
                />
                <button
                  onClick={() => { setTiers((x) => x.filter((_, idx) => idx !== i)); setDone(false); }}
                  className="ml-auto grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-danger"
                  aria-label="Remove tier"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
            ))}
            {tiers.length < 8 && (
              <button
                onClick={() => { setTiers((x) => [...x, { maxValue: 100, factor: 0.9 }]); setDone(false); }}
                className="w-full rounded-xl border border-dashed border-slate-300 py-2 text-sm text-slate-500 transition-colors hover:border-brand hover:text-brand"
              >
                + Add tier
              </button>
            )}
          </div>
        </Card>

        <div className="flex items-center gap-3">
          <Button onClick={save} disabled={!valid || !isDirty} loading={busy}>
            Save strategy
          </Button>
          {!valid && <span className="text-sm text-danger">Check the values above</span>}
          {err && <span className="text-sm text-danger">{err}</span>}
          {done && !isDirty && <span className="text-sm text-ok">Saved</span>}
        </div>
      </div>

      {/* Live preview */}
      <div className="lg:col-span-3">
        <Card>
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-slate-700">Live preview</div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              custom ref $
              <Input
                value={customRef}
                onChange={(e) => setCustomRef(e.target.value)}
                inputMode="decimal"
                placeholder="—"
                className="w-24 tabular-nums"
              />
            </div>
          </div>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              <tr>
                <th className="py-2">Reference</th>
                <th className="py-2 text-right">Opening</th>
                <th className="py-2 text-right">Suggested buy</th>
                <th className="py-2 text-right">vs saved</th>
                <th className="py-2 text-right">Retail</th>
              </tr>
            </thead>
            <TBody>
              {refs.sort((a, b) => a - b).map((ref) => {
                const q = computeQuote(ref, draft);
                const s = computeQuote(ref, savedStrategy);
                const delta = (q.suggestedBuy ?? 0) - (s.suggestedBuy ?? 0);
                return (
                  <TR key={ref}>
                    <TD className="tabular-nums">
                      {money(ref)}{" "}
                      {q.strategy.tierApplied && (
                        <span className="ml-1 rounded bg-slate-100 px-1 py-0.5 text-[10px] text-slate-500">tier</span>
                      )}
                    </TD>
                    <TD align="right">{money(q.openingOffer)}</TD>
                    <TD align="right" className="font-medium text-brand">{money(q.suggestedBuy)}</TD>
                    <TD align="right" className={cn(delta > 0 ? "text-ok" : delta < 0 ? "text-danger" : "text-slate-300")}>
                      {delta === 0 ? "—" : `${delta > 0 ? "+" : ""}${money(delta)}`}
                    </TD>
                    <TD align="right" className="text-slate-500">{money(q.suggestedRetail)}</TD>
                  </TR>
                );
              })}
            </TBody>
          </table>
          <p className="mt-3 text-xs text-slate-400">Final quote = platform base (Crossing Value) ⊕ this overlay. Edits preview live; save to apply.</p>
        </Card>
      </div>
    </div>
  );
}
