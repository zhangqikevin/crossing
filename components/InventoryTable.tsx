"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { money, SCOPE_LABEL } from "@/lib/format";
import {
  StatusBadge,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  TableEmpty,
  Modal,
  Button,
  Field,
  Input,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { CardThumb } from "@/components/CardThumb";
import CustomerPicker, { type PickedCustomer } from "@/components/CustomerPicker";
import { createListing } from "@/lib/actions/marketplace";
import { CardSearchFilter, useCardFilter } from "@/components/CardSearchFilter";

export type InvRow = {
  id: string;
  cardId: string | null;
  certNumber: string;
  name: string;
  grade: string;
  gradingCompany: string | null;
  gradeNumber: string | null;
  category: string | null;
  brand: string | null;
  year: number | null;
  subject: string | null;
  variety: string | null;
  imageUrl: string | null;
  buyPrice: number;
  suggestedRetail: number | null;
  soldPrice: number | null;
  status: string;
  shareScope: string;
  storeName: string;
  inAt: string;
};

const FILTERS = [
  { label: "All", value: "" },
  { label: "In stock", value: "IN_STOCK" },
  { label: "Listed", value: "LISTED" },
  { label: "Sold", value: "SOLD" },
];

export default function InventoryTable({ rows }: { rows: InvRow[] }) {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [sellTarget, setSellTarget] = useState<InvRow | null>(null);
  const [listTarget, setListTarget] = useState<InvRow | null>(null);

  const statusRows = useMemo(() => (status === "" ? rows : rows.filter((r) => r.status === status)), [rows, status]);
  const { q, setQ, selected, setFacet, facets, filtered, active, clear } = useCardFilter(statusRows);

  const statusChips = (
    <div className="flex flex-wrap items-center gap-1">
      {FILTERS.map((f) => {
        const on = status === f.value;
        return (
          <button
            key={f.value || "all"}
            type="button"
            onClick={() => setStatus(f.value)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              on ? "bg-brand text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
          >
            {f.label}
          </button>
        );
      })}
    </div>
  );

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
        extra={statusChips}
        count={filtered.length === rows.length ? `${rows.length} cards` : `${filtered.length} of ${rows.length} cards`}
      />

      <Table>
        <THead>
          <tr>
            <TH>Card</TH>
            <TH>Grade</TH>
            <TH>Cert</TH>
            <TH align="right">Buy</TH>
            <TH align="right">Sugg. retail</TH>
            <TH>Status</TH>
            <TH>Store</TH>
            <TH align="right"> </TH>
          </tr>
        </THead>
        <TBody>
          {filtered.map((r) => (
            <TR key={r.id}>
              <TD>
                {r.cardId ? (
                  <Link href={`/cards/${r.cardId}`} className="group flex items-center gap-2.5">
                    <CardThumb src={r.imageUrl} alt={r.name} className="h-10 w-7" />
                    <span className="font-medium text-ink group-hover:text-brand group-hover:underline">{r.name}</span>
                  </Link>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <CardThumb src={r.imageUrl} alt={r.name} className="h-10 w-7" />
                    <span className="font-medium text-ink">{r.name}</span>
                  </div>
                )}
              </TD>
              <TD>{r.grade}</TD>
              <TD className="font-mono text-xs text-slate-500">{r.certNumber}</TD>
              <TD align="right">{money(r.buyPrice)}</TD>
              <TD align="right">{money(r.suggestedRetail)}</TD>
              <TD>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={r.status} />
                  {r.status === "SOLD" && r.soldPrice != null && (
                    <span className="text-xs tabular-nums text-slate-400">{money(r.soldPrice)}</span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400">{SCOPE_LABEL[r.shareScope]}</span>
              </TD>
              <TD className="text-xs text-slate-500">{r.storeName}</TD>
              <TD align="right">
                {r.status === "IN_STOCK" && (
                  <div className="inline-flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setListTarget(r)}>
                      List
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setSellTarget(r)}>
                      Mark sold
                    </Button>
                  </div>
                )}
                {r.status === "LISTED" && <span className="text-xs text-slate-400">On marketplace</span>}
              </TD>
            </TR>
          ))}
          {filtered.length === 0 && <TableEmpty colSpan={8}>No matching inventory</TableEmpty>}
        </TBody>
      </Table>

      <SellModal
        row={sellTarget}
        onClose={() => setSellTarget(null)}
        onDone={() => {
          setSellTarget(null);
          router.refresh();
        }}
      />
      <ListModal
        row={listTarget}
        onClose={() => setListTarget(null)}
        onDone={() => {
          setListTarget(null);
          router.refresh();
        }}
      />
    </div>
  );
}

function ListModal({ row, onClose, onDone }: { row: InvRow | null; onClose: () => void; onDone: () => void }) {
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // reset when target changes
  const askValue = row && ask === "" && row.suggestedRetail != null ? String(row.suggestedRetail) : ask;

  async function confirm() {
    if (!row) return;
    const askPrice = parseFloat(askValue);
    if (!Number.isFinite(askPrice) || askPrice <= 0) {
      setErr("Enter a valid ask price");
      return;
    }
    setBusy(true);
    setErr(null);
    const res = await createListing({ inventoryItemId: row.id, askPrice });
    setBusy(false);
    if (res.ok) {
      setAsk("");
      onDone();
    } else setErr(res.error);
  }

  return (
    <Modal
      open={!!row}
      onClose={() => {
        setAsk("");
        setErr(null);
        onClose();
      }}
      title="List on Marketplace"
      subtitle={row ? `${row.name} · ${row.grade}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={confirm} loading={busy}>
            List it
          </Button>
        </>
      }
    >
      {row && (
        <div className="space-y-3">
          <Field label="Ask price">
            <Input
              autoFocus
              value={askValue}
              onChange={(e) => setAsk(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirm()}
              inputMode="decimal"
            />
          </Field>
          <p className="text-xs text-slate-500">
            Cost basis {money(row.buyPrice)} · visible to other stores until sold or withdrawn.
          </p>
          {err && <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>}
        </div>
      )}
    </Modal>
  );
}

function SellModal({ row, onClose, onDone }: { row: InvRow | null; onClose: () => void; onDone: () => void }) {
  const [price, setPrice] = useState("");
  const [buyer, setBuyer] = useState<PickedCustomer | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const priceValue = row && price === "" && row.suggestedRetail != null ? String(row.suggestedRetail) : price;

  async function confirm() {
    if (!row) return;
    const soldPrice = parseFloat(priceValue);
    if (!Number.isFinite(soldPrice) || soldPrice < 0) {
      setErr("Enter a valid sold price");
      return;
    }
    setBusy(true);
    setErr(null);
    const res = await fetch(`/api/inventory/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SELL", soldPrice, soldToId: buyer?.id ?? null }),
    });
    setBusy(false);
    if (res.ok) {
      setPrice("");
      setBuyer(null);
      onDone();
    } else setErr("Action failed, please retry");
  }

  const margin = parseFloat(priceValue) - (row?.buyPrice ?? 0);

  return (
    <Modal
      open={!!row}
      onClose={() => {
        setPrice("");
        setErr(null);
        onClose();
      }}
      title="Mark as sold"
      subtitle={row ? `${row.name} · ${row.grade}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={confirm} loading={busy}>
            Confirm sale
          </Button>
        </>
      }
    >
      {row && (
        <div className="space-y-3">
          <Field label="Sold price">
            <Input
              autoFocus
              value={priceValue}
              onChange={(e) => setPrice(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirm()}
              inputMode="decimal"
            />
          </Field>
          <Field label="Buyer" hint="optional">
            <CustomerPicker value={buyer} onChange={setBuyer} />
          </Field>
          {Number.isFinite(margin) && (
            <div className="text-xs text-slate-500">
              Buy {money(row.buyPrice)} · Margin{" "}
              <span className={cn("font-medium tabular-nums", margin >= 0 ? "text-ok" : "text-danger")}>
                {margin >= 0 ? "+" : ""}
                {money(margin)}
              </span>
            </div>
          )}
          {err && <div className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>}
        </div>
      )}
    </Modal>
  );
}
