"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { money } from "@/lib/format";
import { CardThumb } from "@/components/CardThumb";
import { Button, Modal } from "@/components/ui";
import { DeltaBadge } from "@/components/DeltaBadge";
import { placeOrder } from "@/lib/actions/marketplace";
import { CardSearchFilter, useCardFilter } from "@/components/CardSearchFilter";

export type BrowseListing = {
  id: string;
  askPrice: number;
  name: string;
  certNumber: string;
  grade: string;
  gradingCompany: string | null;
  gradeNumber: string | null;
  category: string | null;
  brand: string | null;
  year: number | null;
  subject: string | null;
  variety: string | null;
  imageUrl: string | null;
  sellerName: string;
  sellerType: string;
  isOwn: boolean;
  changePct: number | null;
};

const HOLO =
  "linear-gradient(115deg, transparent 30%, rgba(255,255,255,.6) 45%, transparent 60%), linear-gradient(115deg, rgba(34,211,238,.45), rgba(167,139,250,.45), rgba(244,114,182,.45), rgba(250,204,21,.45), rgba(34,211,238,.45))";

export default function MarketplaceBrowse({ listings }: { listings: BrowseListing[] }) {
  const router = useRouter();
  const [target, setTarget] = useState<BrowseListing | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const { q, setQ, selected, setFacet, facets, filtered, active, clear } = useCardFilter(listings);

  async function confirmOrder() {
    if (!target) return;
    setBusy(true);
    setErr(null);
    const res = await placeOrder({ listingId: target.id });
    setBusy(false);
    if (res.ok) {
      setTarget(null);
      router.refresh();
    } else setErr(res.error);
  }

  return (
    <div>
      <CardSearchFilter
        q={q}
        onSearch={setQ}
        facets={facets}
        selected={selected}
        onFacet={setFacet}
        active={active}
        onClear={clear}
        count={filtered.length === listings.length ? `${listings.length} listings` : `${filtered.length} of ${listings.length} listings`}
      />
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-16 text-center text-sm text-slate-400">
          No listings match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {filtered.map((l) => (
          <div
            key={l.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-all hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover"
          >
            {/* media — card fills most of a square pedestal, slim side margins; holo on hover */}
            <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 to-slate-50">
              <span
                className="animate-holo pointer-events-none absolute inset-0 z-10 opacity-0 mix-blend-overlay transition-opacity duration-300 group-hover:opacity-60"
                style={{ backgroundImage: HOLO }}
              />
              <CardThumb src={l.imageUrl} alt={l.name} className="aspect-[5/7] h-[92%] shadow-md" />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2">
              <div className="line-clamp-2 min-h-[2.5rem] text-[13px] font-semibold leading-tight tracking-tight text-ink">
                {l.name}
              </div>
              <div className="flex items-center gap-1">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">{l.grade}</span>
                {l.isOwn && (
                  <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[9px] font-semibold text-brand-700">Yours</span>
                )}
                <span className="ml-auto truncate text-[10px] text-slate-400">{l.sellerName}</span>
              </div>
              <div className="flex items-end justify-between gap-1">
                <span className="text-base font-semibold tabular-nums text-ink">{money(l.askPrice)}</span>
                <DeltaBadge pct={l.changePct} />
              </div>
              {l.isOwn ? (
                <div className="rounded-md bg-slate-50 py-1 text-center text-[10px] font-medium text-slate-400">Your listing</div>
              ) : (
                <Button onClick={() => setTarget(l)} size="sm" fullWidth>
                  Place order
                </Button>
              )}
            </div>
          </div>
        ))}
        </div>
      )}

      <Modal
        open={!!target}
        onClose={() => {
          setErr(null);
          setTarget(null);
        }}
        title="Place order"
        subtitle={target ? `${target.name} · ${target.grade}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button onClick={confirmOrder} loading={busy}>
              Reserve & order
            </Button>
          </>
        }
      >
        {target && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="text-sm text-slate-500">Ask price</span>
              <span className="text-lg font-semibold tabular-nums text-ink">{money(target.askPrice)}</span>
            </div>
            <p className="text-sm text-slate-500">
              This reserves the card from <span className="font-medium text-slate-700">{target.sellerName}</span> until
              the seller confirms the transfer.
            </p>
            {err && <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>}
          </div>
        )}
      </Modal>
    </div>
  );
}
