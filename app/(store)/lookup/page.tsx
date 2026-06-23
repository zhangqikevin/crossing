"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { money, num, formatDate } from "@/lib/format";
import { CardThumb } from "@/components/CardThumb";
import { DeltaBadge } from "@/components/DeltaBadge";
import { PriceChart } from "@/components/PriceChart";
import CustomerPicker, { type PickedCustomer } from "@/components/CustomerPicker";
import {
  PageHeader,
  Card,
  Button,
  Field,
  Input,
  Modal,
  Textarea,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  TableEmpty,
  CardSkeleton,
} from "@/components/ui";
import { cn } from "@/lib/cn";

type Quote = {
  priceable: boolean;
  ref: number | null;
  platformBase: { low: number; high: number } | null;
  suggestedBuy: number | null;
  openingOffer: number | null;
  suggestedRetail: number | null;
  strategy: { mode: string; baseFactor: number; modeAdjust: number; tierApplied: boolean };
  scripts: string[];
  note?: string;
};

type CardImage = { url: string; position: string | null };
type PopEntry = { gradingCompany: string; gradeNumber: string; count: number };
type AltPoint = { date: string; value: number };
type MarketTxn = {
  id: string;
  date: string;
  price: number;
  auctionHouse: string | null;
  auctionType: string | null;
  label: string | null;
  grade: string | null;
  company: string | null;
  url: string | null;
};
type Subgrades = {
  centering: string | null;
  corners: string | null;
  edges: string | null;
  surfaces: string | null;
  autograph: string | null;
  qualifier: string | null;
};

type CardResult = {
  certNumber: string;
  cardId: string;
  name: string;
  grade: string;
  gradingCompany: string;
  gradeNumber: string;
  altValue: number | null;
  altValuePrev: number | null;
  changePct: number | null;
  totalPop: number;
  popsByCompany: string;
  imageUrl: string | null;
  year: number | null;
  subject: string | null;
  category: string | null;
  brand: string | null;
  variety: string | null;
  cardNumber: string | null;
  printRun: string | number | null;
  images: CardImage[];
  confidence: number | null;
  rangeLow: number | null;
  rangeHigh: number | null;
  pops: PopEntry[];
  series: AltPoint[];
  transactions: MarketTxn[];
  listingId: string | null;
  subgrades: Subgrades;
  quote: Quote;
  canHqPay: boolean; // Crossing 自营门店：可走总部 Zelle/PayPal 远程付款
};

// 批量查价仍走轻量查询，只用到下列字段。
type BatchCard = {
  certNumber: string;
  name: string;
  grade: string;
  altValue: number | null;
  changePct: number | null;
  quote: Quote;
};

type BatchRow =
  | { certNumber: string; ok: true; data: BatchCard }
  | { certNumber: string; ok: false; error: string };

async function postPrice(payload: object) {
  const res = await fetch("/api/price", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Service error (${res.status})`);
  return res.json();
}

const ERROR_BLOCK = "rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100";

export default function LookupPage() {
  const [mode, setMode] = useState<"single" | "batch">("single");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intake"
        title="Price Lookup"
        subtitle="Enter a grading cert number for reference price, POP, and layered pricing guidance."
      />

      <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 text-sm">
        {(["single", "batch"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn(
              "rounded-lg px-4 py-1.5 font-medium transition-colors",
              mode === m ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            {m === "single" ? "Single" : "Batch"}
          </button>
        ))}
      </div>

      {mode === "single" ? <SingleLookup /> : <BatchLookup />}
    </div>
  );
}

function SingleLookup() {
  const [cert, setCert] = useState("115846330"); // debug default: real card w/ image (Curry RC)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CardResult | null>(null);

  async function run() {
    if (!cert.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const json = await postPrice({ certNumber: cert.trim() });
      if (json.ok) setResult(json.result);
      else setError(json.error || "Lookup failed");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Grading cert number</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Input
            value={cert}
            onChange={(e) => setCert(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            placeholder="e.g. 49379203"
            className="h-12 flex-1 text-base"
          />
          <Button onClick={run} loading={loading} size="lg" className="sm:w-40">
            Look up
          </Button>
        </div>
      </Card>

      {error && <div className={ERROR_BLOCK}>{error}</div>}
      {loading && <CardSkeleton />}
      {result && <ResultCard key={result.certNumber} r={result} />}
    </div>
  );
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

function NameWithNumber({ name, cardNumber }: { name: string; cardNumber: string | null }) {
  if (!cardNumber) return <>{name}</>;
  const tag = `#${cardNumber}`;
  const idx = name.indexOf(tag);
  if (idx === -1)
    return (
      <>
        {name} <span className="text-brand">{tag}</span>
      </>
    );
  return (
    <>
      {name.slice(0, idx)}
      <span className="text-brand">{tag}</span>
      {name.slice(idx + tag.length)}
    </>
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

function PopBox({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div
      className={cn(
        "min-w-[3.25rem] rounded-lg px-3 py-1.5 text-center ring-1",
        highlight ? "bg-brand-50 ring-brand-200" : "bg-white ring-slate-200"
      )}
    >
      <div className={cn("text-[10px] font-semibold uppercase tracking-wide", highlight ? "text-brand-700" : "text-slate-400")}>
        {label}
      </div>
      <div className={cn("text-sm font-semibold tabular-nums", highlight ? "text-brand" : "text-ink")}>{num(value)}</div>
    </div>
  );
}

function PopDashboard({ pops, currentCompany, currentGrade }: { pops: PopEntry[]; currentCompany: string; currentGrade: string }) {
  const grouped: Record<string, { total: number; grades: Record<string, number> }> = {};
  for (const p of pops) {
    const g = (grouped[p.gradingCompany] ??= { total: 0, grades: {} });
    g.total += p.count;
    g.grades[p.gradeNumber] = (g.grades[p.gradeNumber] ?? 0) + p.count;
  }
  const order = ["PSA", "CGC", "BGS", "SGC"];
  const companies = [...order.filter((c) => grouped[c]), ...Object.keys(grouped).filter((c) => !order.includes(c))];
  const [company, setCompany] = useState(grouped[currentCompany] ? currentCompany : companies[0] ?? "");

  const data = grouped[company] ?? { total: 0, grades: {} };
  const curG = parseFloat(currentGrade);
  const base = [10, 9, 8, 7];
  const grades = Number.isFinite(curG) && !base.includes(curG) ? [curG, ...base] : base;
  const countFor = (g: number) =>
    Object.entries(data.grades).reduce((s, [k, v]) => (parseFloat(k) === g ? s + v : s), 0);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2 pr-1">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">POP</span>
        <select
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm font-medium text-ink focus:border-brand-300 focus:outline-none"
        >
          {companies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <PopBox label="ALL" value={data.total} />
      {grades.map((g) => (
        <PopBox key={g} label={String(g)} value={countFor(g)} highlight={company === currentCompany && g === curG} />
      ))}
    </div>
  );
}

function SpecsCard({ r }: { r: CardResult }) {
  const specs: Array<{ label: string; value: React.ReactNode; mono?: boolean }> = [
    { label: "Year", value: r.year ?? "—" },
    { label: "Brand", value: r.brand || "—" },
    { label: "Card No", value: r.cardNumber || "—" },
    { label: "Subject", value: r.subject || "—" },
    { label: "Category", value: r.category ? titleCase(r.category) : "—" },
    { label: "Variety", value: r.variety || "—" },
    { label: "Print run", value: r.printRun ?? "—" },
    { label: "Cert", value: r.certNumber, mono: true },
    { label: "Company", value: r.gradingCompany },
    { label: "Grade", value: r.gradeNumber },
  ];
  const sg = r.subgrades;
  for (const [label, value] of [
    ["Centering", sg.centering],
    ["Corners", sg.corners],
    ["Edges", sg.edges],
    ["Surfaces", sg.surfaces],
    ["Autograph", sg.autograph],
    ["Qualifier", sg.qualifier],
  ] as Array<[string, string | null]>) {
    if (value) specs.push({ label, value });
  }

  return (
    <Card>
      <div className="mb-3 text-sm font-semibold text-slate-700">Specifications</div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
        {specs.map((s) => (
          <div key={s.label} className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{s.label}</div>
            <div
              className={cn("mt-0.5 truncate text-sm text-slate-700", s.mono && "font-mono text-xs")}
              title={typeof s.value === "string" ? s.value : undefined}
            >
              {s.value}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function prettyType(t: string | null): string {
  if (!t) return "Fixed price";
  return titleCase(t);
}

function SalesTable({ txns, fallbackGrade }: { txns: MarketTxn[]; fallbackGrade: string }) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Date</TH>
          <TH>Auction house</TH>
          <TH>Grade</TH>
          <TH>Type</TH>
          <TH align="right">Price</TH>
        </tr>
      </THead>
      <TBody>
        {txns.map((t) => (
          <TR key={t.id}>
            <TD className="whitespace-nowrap text-slate-600">{formatDate(t.date)}</TD>
            <TD>{t.auctionHouse || "—"}</TD>
            <TD className="whitespace-nowrap tabular-nums">
              {t.company ? `${t.company} ${t.grade ?? fallbackGrade}` : t.grade ?? fallbackGrade}
            </TD>
            <TD className="text-xs text-slate-500">{t.label || prettyType(t.auctionType)}</TD>
            <TD align="right">
              {t.url ? (
                <a href={t.url} target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
                  {money(t.price)}
                </a>
              ) : (
                <span className="font-medium">{money(t.price)}</span>
              )}
            </TD>
          </TR>
        ))}
        {txns.length === 0 && <TableEmpty colSpan={5}>No recorded sales for this grade.</TableEmpty>}
      </TBody>
    </Table>
  );
}

function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/80 p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl" />
    </div>
  );
}

function ResultCard({ r }: { r: CardResult }) {
  const [zoom, setZoom] = useState<string | null>(null);
  const front = r.images.find((i) => i.position === "FRONT")?.url ?? r.imageUrl ?? r.images[0]?.url ?? null;
  const subtitle = [r.year, r.subject, r.brand, r.variety].filter(Boolean).join(" · ");
  const altHref = r.listingId ? `https://alt.xyz/itm/${r.listingId}` : null;
  const psaHref = r.gradingCompany === "PSA" ? `https://www.psacard.com/cert/${r.certNumber}/psa` : null;
  const linkCls = "rounded-md border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50";

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-5 sm:flex-row">
          <button
            type="button"
            onClick={() => front && setZoom(front)}
            className="group relative mx-auto w-40 shrink-0 sm:mx-0"
            aria-label="Zoom card image"
          >
            <div className="aspect-[5/7] overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {front ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={front}
                  alt={r.name}
                  className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                />
              ) : (
                <CardThumb src={null} alt={r.name} className="h-full w-full" />
              )}
            </div>
            {front && (
              <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                Zoom
              </span>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{subtitle || "—"}</div>
            <h2 className="mt-1 text-xl font-semibold leading-snug tracking-tight text-ink">
              <NameWithNumber name={r.name} cardNumber={r.cardNumber} />
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">{r.grade}</span>
              <span className="font-mono text-xs text-slate-400">Cert {r.certNumber}</span>
              {altHref && (
                <a href={altHref} target="_blank" rel="noopener noreferrer" className={linkCls}>
                  Alt.xyz ↗
                </a>
              )}
              {psaHref && (
                <a href={psaHref} target="_blank" rel="noopener noreferrer" className={linkCls}>
                  PSA ↗
                </a>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <ValTile label="Alt value">
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span className="text-xl font-semibold tabular-nums text-ink">{money(r.altValue)}</span>
                  <DeltaBadge pct={r.changePct} />
                </div>
              </ValTile>
              <ValTile label="Range">
                <span className="text-sm font-medium tabular-nums text-slate-700">
                  {r.rangeLow != null && r.rangeHigh != null ? `${money(r.rangeLow)} – ${money(r.rangeHigh)}` : "—"}
                </span>
              </ValTile>
              <ValTile label="Confidence">
                <span className="text-xl font-semibold tabular-nums text-ink">
                  {r.confidence != null ? `${Math.round(r.confidence)}%` : "—"}
                </span>
              </ValTile>
              <ValTile label="Total POP">
                <span className="text-xl font-semibold tabular-nums text-ink">{num(r.totalPop)}</span>
              </ValTile>
            </div>
          </div>
        </div>

        {r.pops.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <PopDashboard
              key={`${r.certNumber}-${r.gradeNumber}`}
              pops={r.pops}
              currentCompany={r.gradingCompany}
              currentGrade={r.gradeNumber}
            />
          </div>
        )}
      </Card>

      <Card className="ring-1 ring-brand-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-700">Crossing pricing</div>
          <span className="text-xs text-slate-400">Primary action ↓</span>
        </div>
        <QuoteBlock q={r.quote} />
        <IntakeAction r={r} />
      </Card>

      <SpecsCard r={r} />

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm font-semibold text-slate-700">Price trend</div>
          <span className="text-xs text-slate-400">{r.grade}</span>
        </div>
        <PriceChart points={r.series} />
      </Card>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700">Recent sales</h3>
          <span className="text-xs text-slate-400">
            {r.grade} · {r.transactions.length} shown
          </span>
        </div>
        <SalesTable txns={r.transactions} fallbackGrade={r.gradeNumber} />
      </div>

      {zoom && <Lightbox src={zoom} alt={r.name} onClose={() => setZoom(null)} />}
    </div>
  );
}

function QuoteBlock({ q }: { q: Quote }) {
  if (!q.priceable) {
    return (
      <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-100">
        {q.note ?? "Automatic pricing unavailable."}
        <ul className="mt-1 list-disc pl-5">
          {q.scripts.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr_1fr]">
        <div className="rounded-xl bg-brand-50 p-3 ring-1 ring-brand-100">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-700">Suggested buy · floor</div>
          <div className="mt-0.5 text-3xl font-bold tabular-nums text-brand">{money(q.suggestedBuy)}</div>
        </div>
        <Stat label="Opening offer" value={money(q.openingOffer)} />
        <Stat label="Suggested retail" value={money(q.suggestedRetail)} />
      </div>
      <div className="mt-2 text-xs text-slate-400">
        Platform base range {money(q.platformBase?.low)} – {money(q.platformBase?.high)} (placeholder, pending Buyer calibration)
      </div>
      {q.scripts.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-slate-600">
          {q.scripts.map((s, i) => (
            <li key={i}>· {s}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

type PaymentResult = { method: string; paidBy: string; dest: string | null; amount: number };

// Intake = the page's primary action. A prominent CTA opens a focused modal that
// captures buy price, seller, and (for Crossing-owned stores) the payout method.
function IntakeAction({ r }: { r: CardResult }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<{ amount: number; payment: PaymentResult; seller: string | null } | null>(null);

  if (done) {
    const p = done.payment;
    const line =
      p.paidBy === "HQ"
        ? `HQ paid ${money(p.amount)} to ${p.dest} via ${titleCase(p.method)}.`
        : `Store paid ${money(p.amount)} in cash${done.seller ? ` to ${done.seller}` : ""}.`;
    return (
      <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-100">
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-800">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-600 text-[11px] text-white">✓</span>
          Intake complete — now in cloud inventory.
        </div>
        <div className="mt-1 pl-7 text-sm text-emerald-700">{line}</div>
        <div className="mt-2 pl-7">
          <Button variant="secondary" size="sm" href="/inventory">
            View in inventory
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Button size="lg" fullWidth onClick={() => setOpen(true)} className="mt-4 shadow-brand-glow">
        Intake this card{r.quote.suggestedBuy != null ? ` · ${money(r.quote.suggestedBuy)}` : ""}
      </Button>
      <IntakeModal
        r={r}
        open={open}
        onClose={() => setOpen(false)}
        onDone={(amount, payment, seller) => {
          setOpen(false);
          setDone({ amount, payment, seller });
          router.refresh();
        }}
      />
    </>
  );
}

const PAY_METHODS = [
  { value: "CASH", label: "Cash", hint: "Store pays the seller in cash, offline." },
  { value: "ZELLE", label: "Zelle", hint: "HQ pays the seller directly via Zelle." },
  { value: "PAYPAL", label: "PayPal", hint: "HQ pays the seller directly via PayPal." },
] as const;

function IntakeModal({
  r,
  open,
  onClose,
  onDone,
}: {
  r: CardResult;
  open: boolean;
  onClose: () => void;
  onDone: (amount: number, payment: PaymentResult, seller: string | null) => void;
}) {
  const [actualBuy, setActualBuy] = useState<string>(r.quote.suggestedBuy != null ? String(r.quote.suggestedBuy) : "");
  const [customer, setCustomer] = useState<PickedCustomer | null>(null);
  const [method, setMethod] = useState<string>("CASH");
  const [dest, setDest] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const remote = r.canHqPay && (method === "ZELLE" || method === "PAYPAL");
  const methods = r.canHqPay ? PAY_METHODS : PAY_METHODS.filter((m) => m.value === "CASH");
  const activeHint = PAY_METHODS.find((m) => m.value === method)?.hint;

  async function submit() {
    const buy = parseFloat(actualBuy);
    if (!Number.isFinite(buy) || buy < 0) return setErr("Enter a valid buy price");
    if (remote && !dest.trim()) return setErr("Enter the seller's Zelle/PayPal to route HQ payment");
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certNumber: r.certNumber,
          cardId: r.cardId,
          refValue: r.altValue,
          platformBaseLow: r.quote.platformBase?.low ?? null,
          platformBaseHigh: r.quote.platformBase?.high ?? null,
          suggestedBuy: r.quote.suggestedBuy,
          suggestedRetail: r.quote.suggestedRetail,
          actualBuy: buy,
          customerId: customer?.id ?? null,
          customerRef: customer?.name ?? null,
          paymentMethod: method,
          paymentDest: remote ? dest.trim() : null,
        }),
      });
      const json = await res.json();
      if (json.ok) onDone(buy, json.payment as PaymentResult, customer?.name ?? null);
      else setErr(json.error || "Intake failed");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Intake this card"
      subtitle={`${r.name} · ${r.grade}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            {remote ? "Confirm & route HQ payment" : "Confirm intake"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Actual buy price">
            <Input value={actualBuy} onChange={(e) => setActualBuy(e.target.value)} inputMode="decimal" autoFocus />
          </Field>
          <Field label="Seller" hint="optional">
            <CustomerPicker value={customer} onChange={setCustomer} />
          </Field>
        </div>

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Payment to seller</div>
          <div className="mt-1.5 inline-flex w-full gap-1 rounded-xl bg-slate-100 p-1">
            {methods.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMethod(m.value)}
                className={cn(
                  "flex-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  method === m.value ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          {activeHint && <p className="mt-1.5 text-xs text-slate-500">{activeHint}</p>}
          {remote && (
            <div className="mt-2">
              <Field label={method === "ZELLE" ? "Seller's Zelle (email / phone)" : "Seller's PayPal (email)"}>
                <Input
                  value={dest}
                  onChange={(e) => setDest(e.target.value)}
                  placeholder={method === "ZELLE" ? "name@email.com or (555) 555-1234" : "name@email.com"}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                />
              </Field>
            </div>
          )}
          {!r.canHqPay && (
            <p className="mt-1.5 text-xs text-slate-400">
              HQ Zelle/PayPal payout is available to Crossing-owned stores only.
            </p>
          )}
        </div>

        {err && <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>}
      </div>
    </Modal>
  );
}

function BatchLookup() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<BatchRow[] | null>(null);

  async function run() {
    const certs = text
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (certs.length === 0) return;
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      const json = await postPrice({ certNumbers: certs });
      setRows(json.results ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  const okRows = rows?.filter((r): r is Extract<BatchRow, { ok: true }> => r.ok) ?? [];
  const total = okRows.reduce((s, r) => s + (r.data.quote.suggestedBuy ?? 0), 0);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Cert numbers</label>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Multiple cert numbers, separated by newlines or commas"
          rows={4}
          className="mt-2 font-mono"
        />
        <Button onClick={run} loading={loading} className="mt-3">
          Look up batch
        </Button>
      </Card>

      {error && <div className={ERROR_BLOCK}>{error}</div>}

      {rows && (
        <Table maxHeight="max-h-[70vh]">
          <THead>
            <tr>
              <TH>Cert</TH>
              <TH>Card</TH>
              <TH>Grade</TH>
              <TH align="right">Alt</TH>
              <TH align="right">30d</TH>
              <TH align="right">Sugg. buy</TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((r, i) => (
              <TR key={i} className={r.ok ? undefined : "bg-rose-50/60 hover:bg-rose-50"}>
                <TD className="font-mono text-xs">{r.certNumber}</TD>
                {r.ok ? (
                  <>
                    <TD className="font-medium text-ink">{r.data.name}</TD>
                    <TD>{r.data.grade}</TD>
                    <TD align="right">{money(r.data.altValue)}</TD>
                    <TD align="right">
                      {r.data.changePct != null ? <DeltaBadge pct={r.data.changePct} /> : <span className="text-slate-300">—</span>}
                    </TD>
                    <TD align="right" className="font-medium">
                      {money(r.data.quote.suggestedBuy)}
                    </TD>
                  </>
                ) : (
                  <td className="px-4 py-2.5 text-sm text-rose-700" colSpan={5}>
                    {r.error}
                  </td>
                )}
              </TR>
            ))}
          </TBody>
          <tfoot className="bg-slate-50 text-sm font-medium">
            <tr>
              <td className="px-4 py-2.5 text-slate-600" colSpan={5}>
                {okRows.length} of {rows.length} succeeded · total suggested buy
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums text-ink">{money(total)}</td>
            </tr>
          </tfoot>
        </Table>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-0.5 text-xl font-semibold tabular-nums text-ink">{value}</div>
    </div>
  );
}
