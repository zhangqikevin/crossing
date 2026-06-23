"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CustomerTypeBadge,
  EmptyState,
  Table,
  THead,
  TH,
  TBody,
  TR,
  TD,
  SearchInput,
  Button,
} from "@/components/ui";
import CustomerForm from "@/components/CustomerForm";

export type CustomerRow = {
  id: string;
  name: string;
  type: string;
  contact: string | null;
  notes: string | null;
  sells: number;
  buys: number;
};

export default function CustomerDirectory({ customers }: { customers: CustomerRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return customers;
    return customers.filter((c) => c.name.toLowerCase().includes(t) || (c.contact ?? "").toLowerCase().includes(t));
  }, [q, customers]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or contact…"
          className="w-full sm:max-w-xs"
        />
        <span className="text-xs tabular-nums text-slate-400">
          {filtered.length === customers.length
            ? `${customers.length} customers`
            : `${filtered.length} of ${customers.length} customers`}
        </span>
        <Button className="ml-auto" onClick={() => setAdding(true)}>
          Add customer
        </Button>
      </div>

      <Table>
        <THead>
          <tr>
            <TH>Name</TH>
            <TH>Type</TH>
            <TH>Contact</TH>
            <TH align="right">Sells</TH>
            <TH align="right">Buys</TH>
            <TH>Notes</TH>
          </tr>
        </THead>
        <TBody>
          {filtered.map((c) => (
            <TR key={c.id}>
              <TD>
                <Link href={`/customers/${c.id}`} className="font-medium text-brand hover:underline">
                  {c.name}
                </Link>
              </TD>
              <TD>
                <CustomerTypeBadge type={c.type} />
              </TD>
              <TD className="text-slate-600">{c.contact ?? "—"}</TD>
              <TD align="right">{c.sells}</TD>
              <TD align="right">{c.buys}</TD>
              <TD className="max-w-[16rem] truncate text-xs text-slate-500">{c.notes ?? ""}</TD>
            </TR>
          ))}
          {filtered.length === 0 && (
            <tr>
              <td colSpan={6} className="p-0">
                <EmptyState title="No customers yet" hint="Add a buyer or seller to start tracking." />
              </td>
            </tr>
          )}
        </TBody>
      </Table>

      {adding && (
        <CustomerForm
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
