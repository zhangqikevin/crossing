"use client";

import { money, formatDate } from "@/lib/format";

export type PrintLine = { certNumber: string; cardName: string; grade: string; declaredValue: number };

export default function PackingListPrint({
  dnNumber,
  fromTenant,
  fromStore,
  toStore,
  carrier,
  tracking,
  declaredValue,
  createdAt,
  shippedAt,
  lines,
}: {
  dnNumber: string;
  fromTenant: string;
  fromStore: string;
  toStore: string;
  carrier: string | null;
  tracking: string | null;
  declaredValue: number;
  createdAt: string;
  shippedAt: string | null;
  lines: PrintLine[];
}) {
  return (
    <div className="mx-auto max-w-3xl px-8 py-8 text-slate-900">
      <div className="no-print mb-6 flex items-center justify-between">
        <button onClick={() => window.history.back()} className="text-sm text-slate-500 hover:text-slate-700">
          ← Back
        </button>
        <button onClick={() => window.print()} className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white">
          Print
        </button>
      </div>

      <div className="flex items-start justify-between border-b border-slate-300 pb-4">
        <div>
          <div className="text-lg font-semibold tracking-tight">Crossing</div>
          <div className="text-sm text-slate-500">Delivery Note / Packing List</div>
        </div>
        <div className="text-right">
          <div className="font-mono text-sm font-semibold">{dnNumber}</div>
          <div className="text-xs text-slate-500">Created {formatDate(createdAt)}</div>
          {shippedAt && <div className="text-xs text-slate-500">Shipped {formatDate(shippedAt)}</div>}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-6 text-sm">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">From</div>
          <div className="mt-1 font-medium">{fromTenant}</div>
          <div className="text-slate-600">{fromStore}</div>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">To</div>
          <div className="mt-1 font-medium">Crossing HQ</div>
          <div className="text-slate-600">{toStore}</div>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Carrier / Tracking</div>
          <div className="mt-1">{carrier ?? "—"}</div>
          <div className="font-mono text-xs text-slate-600">{tracking ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Declared value</div>
          <div className="mt-1 font-medium tabular-nums">{money(declaredValue)}</div>
        </div>
      </div>

      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-y border-slate-300 text-left text-xs uppercase tracking-wide text-slate-500">
            <th className="py-2 pr-2">#</th>
            <th className="py-2 pr-2">Cert</th>
            <th className="py-2 pr-2">Card</th>
            <th className="py-2 pr-2">Grade</th>
            <th className="py-2 pr-2 text-right">Declared</th>
            <th className="py-2 text-center">Rcvd</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className="border-b border-slate-100">
              <td className="py-1.5 pr-2 tabular-nums text-slate-400">{i + 1}</td>
              <td className="py-1.5 pr-2 font-mono text-xs">{l.certNumber}</td>
              <td className="py-1.5 pr-2">{l.cardName}</td>
              <td className="py-1.5 pr-2">{l.grade}</td>
              <td className="py-1.5 pr-2 text-right tabular-nums">{money(l.declaredValue)}</td>
              <td className="py-1.5 text-center">
                <span className="inline-block h-4 w-4 border border-slate-400" />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-300 font-medium">
            <td className="py-2 pr-2" colSpan={4}>
              Total {lines.length} items
            </td>
            <td className="py-2 pr-2 text-right tabular-nums">{money(declaredValue)}</td>
            <td />
          </tr>
        </tfoot>
      </table>

      <div className="mt-10 grid grid-cols-2 gap-8 text-sm">
        <div>
          <div className="h-10 border-b border-slate-400" />
          <div className="mt-1 text-xs text-slate-500">Packed by</div>
        </div>
        <div>
          <div className="h-10 border-b border-slate-400" />
          <div className="mt-1 text-xs text-slate-500">Received by</div>
        </div>
      </div>
    </div>
  );
}
