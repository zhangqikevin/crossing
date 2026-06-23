import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStoreUser, tenantScope } from "@/lib/tenant";
import { money, num, formatDate } from "@/lib/format";
import { computeChangePct } from "@/lib/pokeprice";
import { cn } from "@/lib/cn";
import { DeltaBadge } from "@/components/DeltaBadge";
import { ZoomImage } from "@/components/ZoomImage";

export const dynamic = "force-dynamic";

function titleCase(s: string): string {
  return s.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

type Tx = { type: "BUY" | "SELL"; date: Date; price: number | null; cost?: number | null; party: string | null; store: string | null; note: string | null };

export default async function CardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireStoreUser();
  const scope = tenantScope(user);

  const [card, acquisitions, soldItems, inStock] = await Promise.all([
    prisma.card.findUnique({ where: { id } }),
    prisma.acquisition.findMany({ where: { cardId: id, ...scope }, include: { customer: true, store: true }, orderBy: { createdAt: "desc" } }),
    prisma.inventoryItem.findMany({ where: { cardId: id, status: "SOLD", ...scope }, include: { soldTo: true, store: true }, orderBy: { outAt: "desc" } }),
    prisma.inventoryItem.count({ where: { cardId: id, status: { in: ["IN_STOCK", "LISTED"] }, ...scope } }),
  ]);
  if (!card) notFound();

  const changePct = computeChangePct(card.altValue, card.altValuePrev);

  const txs: Tx[] = [
    ...acquisitions.map((a) => ({
      type: "BUY" as const,
      date: a.createdAt,
      price: a.actualBuy,
      party: a.customer?.name ?? a.customerRef ?? null,
      store: a.store?.name ?? null,
      note: a.paidBy ? `${titleCase(a.paymentMethod ?? "")} · ${a.paidBy === "HQ" ? "HQ paid" : "Store paid"}` : null,
    })),
    ...soldItems.map((s) => ({
      type: "SELL" as const,
      date: s.outAt ?? s.updatedAt,
      price: s.soldPrice,
      cost: s.buyPrice,
      party: s.soldTo?.name ?? null,
      store: s.store?.name ?? null,
      note: null,
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  const buyCount = acquisitions.length;
  const sellCount = soldItems.length;
  const realizedPL = soldItems.reduce((s, it) => s + ((it.soldPrice ?? 0) - it.buyPrice), 0);

  const tag = card.cardNumber ? `#${card.cardNumber}` : null;
  const subtitle = [card.year, card.subject, card.brand, card.variety].filter(Boolean).join(" · ");

  const specs: Array<{ label: string; value: React.ReactNode; mono?: boolean }> = [
    { label: "Year", value: card.year ?? "—" },
    { label: "Brand", value: card.brand || "—" },
    { label: "Card No", value: card.cardNumber || "—" },
    { label: "Subject", value: card.subject || "—" },
    { label: "Category", value: card.category ? titleCase(card.category) : "—" },
    { label: "Variety", value: card.variety || "—" },
    { label: "Print run", value: card.printRun ?? "—" },
    { label: "Company", value: card.gradingCompany },
    { label: "Grade", value: card.gradeNumber },
  ];

  return (
    <div className="space-y-4">
      <Link href="/inventory" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700">
        ← Back to inventory
      </Link>

      {/* Header — mirrors the Lookup result */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="mx-auto w-40 shrink-0 sm:mx-0">
            <ZoomImage src={card.imageUrl} alt={card.name} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{subtitle || "—"}</div>
            <h1 className="mt-1 text-xl font-bold leading-snug tracking-tight text-ink">
              {tag ? (
                <>
                  {card.name.replace(tag, "").trim()} <span className="text-amber-500">{tag}</span>
                </>
              ) : (
                card.name
              )}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
                {card.gradingCompany} {card.gradeNumber}
              </span>
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", inStock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>
                {inStock > 0 ? `${inStock} in stock` : "Not in stock"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <ValTile label="Market value">
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span className="text-xl font-bold tabular-nums text-ink">{money(card.altValue)}</span>
                  <DeltaBadge pct={changePct} />
                </div>
              </ValTile>
              <ValTile label="Total POP">
                <span className="text-xl font-bold tabular-nums text-ink">{num(card.totalPop)}</span>
              </ValTile>
              <ValTile label="Bought / Sold">
                <span className="text-xl font-bold tabular-nums text-ink">
                  {buyCount}<span className="text-slate-300"> / </span>{sellCount}
                </span>
              </ValTile>
              <ValTile label="Realized P/L">
                <span className={cn("text-xl font-bold tabular-nums", realizedPL >= 0 ? "text-emerald-600" : "text-rose-600")}>
                  {realizedPL >= 0 ? "+" : ""}
                  {money(realizedPL)}
                </span>
              </ValTile>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction history (above specifications) */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-bold tracking-tight text-ink">Transaction history</h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">{buyCount} bought</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">{sellCount} sold</span>
            <span className={cn("rounded-full px-2 py-0.5 font-semibold", realizedPL >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
              {realizedPL >= 0 ? "+" : ""}
              {money(realizedPL)} realized
            </span>
          </div>
        </div>
        {txs.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-400">No buy or sell records for this card yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-50/80">
                <tr>
                  {["Type", "Date", "Counterparty", "Store", "Price"].map((h, i) => (
                    <th key={h} className={cn("whitespace-nowrap border-b border-slate-200 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500", i === 4 ? "text-right" : "text-left")}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {txs.map((t, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", t.type === "BUY" ? "bg-sky-50 text-sky-700" : "bg-emerald-50 text-emerald-700")}>
                        {t.type === "BUY" ? "↓ Bought" : "↑ Sold"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">{formatDate(t.date)}</td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {t.party ?? <span className="text-slate-400">—</span>}
                      {t.note && <span className="ml-1.5 text-[11px] text-slate-400">{t.note}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{t.store ?? "—"}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={cn("font-semibold tabular-nums", t.type === "SELL" ? "text-emerald-600" : "text-ink")}>
                        {money(t.price)}
                      </span>
                      {t.type === "SELL" && t.cost != null && t.price != null && (
                        <div className="text-[11px] tabular-nums text-slate-400">
                          margin {t.price - t.cost >= 0 ? "+" : ""}
                          {money(t.price - t.cost)}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Specifications */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="mb-3 text-sm font-bold tracking-tight text-ink">Specifications</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
          {specs.map((s) => (
            <div key={s.label} className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{s.label}</div>
              <div className={cn("mt-0.5 truncate text-sm text-slate-700", s.mono && "font-mono text-xs")} title={typeof s.value === "string" ? s.value : undefined}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ValTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-100">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}
