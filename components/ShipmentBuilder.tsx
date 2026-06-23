"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { money } from "@/lib/format";
import { CardThumb } from "@/components/CardThumb";
import { createShipment } from "@/lib/actions/shipments";
import { Card, Button, Field, Input, Select, SearchInput } from "@/components/ui";

export type CandidateItem = {
  id: string;
  certNumber: string;
  name: string;
  grade: string;
  buyPrice: number;
  imageUrl: string | null;
};

export default function ShipmentBuilder({ items }: { items: CandidateItem[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [carrier, setCarrier] = useState("UPS");
  const [tracking, setTracking] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items;
    return items.filter((i) => i.name.toLowerCase().includes(t) || i.certNumber.toLowerCase().includes(t));
  }, [q, items]);

  const selectedIds = Object.keys(selected).filter((k) => selected[k]);
  const declared = items.filter((i) => selected[i.id]).reduce((s, i) => s + i.buyPrice, 0);

  async function submit() {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setErr(null);
    const res = await createShipment({ inventoryItemIds: selectedIds, carrier, tracking, note });
    setBusy(false);
    if (res.ok) router.push(`/shipments/${res.id}`);
    else setErr(res.error);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      {/* Left: pick items */}
      <div className="space-y-3">
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search in-stock cards"
          className="w-full"
        />
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-400">No in-stock cards to ship.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filtered.map((it) => (
                <li key={it.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-slate-50/60">
                    <input
                      type="checkbox"
                      checked={!!selected[it.id]}
                      onChange={(e) => setSelected((s) => ({ ...s, [it.id]: e.target.checked }))}
                      className="h-4 w-4 accent-brand"
                    />
                    <CardThumb src={it.imageUrl} alt={it.name} className="h-10 w-8" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-ink">{it.name}</div>
                      <div className="text-xs text-slate-500">
                        {it.grade} · <span className="font-mono">{it.certNumber}</span>
                      </div>
                    </div>
                    <div className="text-sm tabular-nums text-slate-600">{money(it.buyPrice)}</div>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Right: shipment details */}
      <Card className="h-fit lg:sticky lg:top-20">
        <div className="text-sm font-semibold text-slate-700">Shipment to HQ</div>
        <div className="mt-3 flex items-baseline justify-between">
          <span className="text-xs text-slate-500">Selected</span>
          <span className="text-2xl font-semibold tabular-nums text-ink">{selectedIds.length}</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-xs text-slate-500">Declared value</span>
          <span className="font-medium tabular-nums text-ink">{money(declared)}</span>
        </div>

        <div className="mt-4 space-y-3">
          <Field label="Carrier">
            <Select value={carrier} onChange={(e) => setCarrier(e.target.value)}>
              <option>UPS</option>
              <option>FedEx</option>
              <option>USPS</option>
              <option>Other</option>
            </Select>
          </Field>
          <Field label="Tracking" hint="optional until shipped">
            <Input value={tracking} onChange={(e) => setTracking(e.target.value)} />
          </Field>
          <Field label="Note">
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>

        <Button onClick={submit} disabled={selectedIds.length === 0} loading={busy} fullWidth className="mt-4">
          Create shipment
        </Button>
        {err && (
          <div className="mt-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>
        )}
      </Card>
    </div>
  );
}
