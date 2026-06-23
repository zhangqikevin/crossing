"use client";

import { money } from "@/lib/format";
import { Section, THead, TH, TBody, TR, TD, TableEmpty } from "@/components/ui";
import { MarketplaceActionButton } from "@/components/MarketplaceActionButton";
import { CardSearchFilter, useCardFilter, applyCardFilter } from "@/components/CardSearchFilter";

export type OrderRow = {
  id: string;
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
  sellerBuyer: string;
  price: number;
  when: string;
};

export default function PlatformMarketplaceTables({ live, transfers }: { live: OrderRow[]; transfers: OrderRow[] }) {
  const all = [...live, ...transfers];
  const { q, setQ, selected, setFacet, facets, active, clear } = useCardFilter(all);
  const liveF = applyCardFilter(live, q, selected);
  const transF = applyCardFilter(transfers, q, selected);

  return (
    <div className="space-y-6">
      <CardSearchFilter
        q={q}
        onSearch={setQ}
        facets={facets}
        selected={selected}
        onFacet={setFacet}
        active={active}
        onClear={clear}
        count={`${liveF.length} live · ${transF.length} transfers`}
      />

      <Section title="Live orders">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Seller → Buyer</TH>
              <TH align="right">Price</TH>
              <TH>Placed</TH>
              <TH align="right">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {liveF.map((o) => (
              <TR key={o.id}>
                <TD>
                  {o.name} <span className="text-xs text-slate-400">· {o.grade}</span>
                </TD>
                <TD className="text-xs text-slate-600">{o.sellerBuyer}</TD>
                <TD align="right">{money(o.price)}</TD>
                <TD className="text-xs text-slate-500">{o.when}</TD>
                <TD align="right">
                  <div className="inline-flex gap-2">
                    <MarketplaceActionButton kind="confirm" id={o.id} label="Force confirm" tone="console" />
                    <MarketplaceActionButton kind="cancel" id={o.id} label="Cancel" tone="ghost" />
                  </div>
                </TD>
              </TR>
            ))}
            {liveF.length === 0 && <TableEmpty colSpan={5}>No live orders</TableEmpty>}
          </TBody>
        </table>
      </Section>

      <Section title="Recent transfers">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Seller → Buyer</TH>
              <TH align="right">Value</TH>
              <TH>Confirmed</TH>
            </tr>
          </THead>
          <TBody>
            {transF.map((o) => (
              <TR key={o.id}>
                <TD>{o.name}</TD>
                <TD className="text-xs text-slate-600">{o.sellerBuyer}</TD>
                <TD align="right">{money(o.price)}</TD>
                <TD className="text-xs text-slate-500">{o.when}</TD>
              </TR>
            ))}
            {transF.length === 0 && <TableEmpty colSpan={4}>No transfers yet</TableEmpty>}
          </TBody>
        </table>
      </Section>
    </div>
  );
}
