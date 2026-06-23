"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { money } from "@/lib/format";
import { receiveShipment } from "@/lib/actions/shipments";
import { cn } from "@/lib/cn";
import { Button, THead, TH, TBody, TR, TD } from "@/components/ui";

type Outcome = "RECEIVED" | "MISSING" | "DAMAGED";
export type ReceiveLine = { id: string; certNumber: string; cardName: string; grade: string; declaredValue: number };

const OPTS: { key: Outcome; label: string; on: string }[] = [
  { key: "RECEIVED", label: "Received", on: "bg-emerald-600 text-white" },
  { key: "MISSING", label: "Missing", on: "bg-slate-600 text-white" },
  { key: "DAMAGED", label: "Damaged", on: "bg-amber-500 text-white" },
];

export default function ReceivePanel({ shipmentId, lines }: { shipmentId: string; lines: ReceiveLine[] }) {
  const router = useRouter();
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>(
    Object.fromEntries(lines.map((l) => [l.id, "RECEIVED" as Outcome]))
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const received = Object.values(outcomes).filter((o) => o === "RECEIVED").length;
  const discrepancy = lines.length - received;

  async function confirm() {
    setBusy(true);
    setErr(null);
    const res = await receiveShipment({
      shipmentId,
      lines: lines.map((l) => ({ shipmentItemId: l.id, outcome: outcomes[l.id] })),
    });
    setBusy(false);
    if (res.ok) {
      setDone(`Transferred ${res.transferred} item${res.transferred === 1 ? "" : "s"} to HQ`);
      router.refresh();
    } else setErr(res.error);
  }

  if (done) {
    return (
      <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-100">{done}</div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Cert</TH>
              <TH align="right">Declared</TH>
              <TH align="center">Outcome</TH>
            </tr>
          </THead>
          <TBody>
            {lines.map((l) => (
              <TR key={l.id}>
                <TD>
                  <div className="font-medium text-ink">{l.cardName}</div>
                  <div className="text-xs text-slate-500">{l.grade}</div>
                </TD>
                <TD className="font-mono text-xs text-slate-500">{l.certNumber}</TD>
                <TD align="right">{money(l.declaredValue)}</TD>
                <TD align="center">
                  <div className="flex justify-center gap-1">
                    {OPTS.map((o) => (
                      <button
                        key={o.key}
                        onClick={() => setOutcomes((s) => ({ ...s, [l.id]: o.key }))}
                        className={cn(
                          "rounded-lg px-2 py-1 text-xs font-medium transition-colors",
                          outcomes[l.id] === o.key ? o.on : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                        )}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </table>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-card">
        <div className="text-sm text-slate-600">
          <span className="font-medium tabular-nums text-emerald-700">{received} received</span> ·{" "}
          <span className={cn("tabular-nums", discrepancy > 0 && "font-medium text-amber-700")}>{discrepancy} discrepancy</span>
        </div>
        <div className="flex items-center gap-3">
          {err && <span className="text-sm text-danger">{err}</span>}
          <Button onClick={confirm} loading={busy} surface="console">
            Receive &amp; Confirm
          </Button>
        </div>
      </div>
    </div>
  );
}
