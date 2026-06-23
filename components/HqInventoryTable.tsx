"use client";

import { money } from "@/lib/format";
import { StatusBadge, Table, THead, TH, TBody, TR, TD, TableEmpty } from "@/components/ui";
import { CardThumb } from "@/components/CardThumb";
import { CardSearchFilter, useCardFilter } from "@/components/CardSearchFilter";

export type HqRow = {
  id: string;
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
  cost: number;
  status: string;
  origin: string;
};

export default function HqInventoryTable({ rows }: { rows: HqRow[] }) {
  const { q, setQ, selected, setFacet, facets, filtered, active, clear } = useCardFilter(rows);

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
        count={filtered.length === rows.length ? `${rows.length} cards` : `${filtered.length} of ${rows.length} cards`}
      />
      <Table>
        <THead>
          <tr>
            <TH>Card</TH>
            <TH>Grade</TH>
            <TH>Cert</TH>
            <TH align="right">Cost</TH>
            <TH>Status</TH>
            <TH>Origin</TH>
          </tr>
        </THead>
        <TBody>
          {filtered.map((it) => (
            <TR key={it.id}>
              <TD>
                <div className="flex items-center gap-2.5">
                  <CardThumb src={it.imageUrl} alt={it.name} className="h-10 w-7" />
                  <span className="font-medium text-ink">{it.name}</span>
                </div>
              </TD>
              <TD>{it.grade}</TD>
              <TD className="font-mono text-xs text-slate-500">{it.certNumber}</TD>
              <TD align="right">{money(it.cost)}</TD>
              <TD>
                <StatusBadge status={it.status} />
              </TD>
              <TD className="text-xs text-slate-500">{it.origin}</TD>
            </TR>
          ))}
          {filtered.length === 0 && <TableEmpty colSpan={6}>No matching cards</TableEmpty>}
        </TBody>
      </Table>
    </div>
  );
}
