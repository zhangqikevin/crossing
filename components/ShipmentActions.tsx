"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markShipped, cancelShipment } from "@/lib/actions/shipments";
import { Button, Field, Input, Select, Modal } from "@/components/ui";

export default function ShipmentActions({ shipmentId, printHref }: { shipmentId: string; printHref: string }) {
  const router = useRouter();
  const [shipOpen, setShipOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [carrier, setCarrier] = useState("UPS");
  const [tracking, setTracking] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function ship() {
    if (!tracking.trim()) {
      setErr("Tracking number is required");
      return;
    }
    setBusy(true);
    setErr(null);
    const res = await markShipped({ shipmentId, carrier, tracking });
    setBusy(false);
    if (res.ok) {
      setShipOpen(false);
      router.refresh();
    } else setErr(res.error);
  }

  async function cancel() {
    setBusy(true);
    setErr(null);
    const res = await cancelShipment(shipmentId);
    setBusy(false);
    if (res.ok) {
      setCancelOpen(false);
      router.refresh();
    } else setErr(res.error);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={() => setShipOpen(true)}>Mark shipped</Button>
      <Button variant="secondary" onClick={() => setCancelOpen(true)} disabled={busy}>
        Cancel
      </Button>
      <Button variant="secondary" href={printHref} target="_blank">
        Print DN / Packing List
      </Button>
      {err && !shipOpen && !cancelOpen && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>
      )}

      <Modal
        open={shipOpen}
        onClose={() => {
          setShipOpen(false);
          setErr(null);
        }}
        title="Mark as shipped"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShipOpen(false)}>
              Cancel
            </Button>
            <Button onClick={ship} loading={busy}>
              Confirm shipped
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Carrier">
            <Select value={carrier} onChange={(e) => setCarrier(e.target.value)}>
              <option>UPS</option>
              <option>FedEx</option>
              <option>USPS</option>
              <option>Other</option>
            </Select>
          </Field>
          <Field label="Tracking number">
            <Input
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && ship()}
            />
          </Field>
          {err && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>
          )}
        </div>
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => {
          setCancelOpen(false);
          setErr(null);
        }}
        title="Cancel shipment"
        subtitle="Items return to in-stock."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              Keep shipment
            </Button>
            <Button variant="danger" onClick={cancel} loading={busy}>
              Cancel shipment
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Cancel this shipment? All packed items return to in-stock.
        </p>
        {err && (
          <div className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>
        )}
      </Modal>
    </div>
  );
}
