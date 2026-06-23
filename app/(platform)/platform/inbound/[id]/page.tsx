import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePlatformUser } from "@/lib/tenant";
import { money, formatDate, LINE_STATUS_LABEL } from "@/lib/format";
import { Card, Section, PageHeader, ShipmentBadge, THead, TH, TBody, TR, TD } from "@/components/ui";
import ReceivePanel, { type ReceiveLine } from "@/components/ReceivePanel";

export const dynamic = "force-dynamic";

export default async function InboundDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePlatformUser();
  const sh = await prisma.shipment.findUnique({
    where: { id },
    include: { items: true, fromTenant: true, fromStore: true, toStore: true },
  });
  if (!sh) notFound();

  const lines: ReceiveLine[] = sh.items.map((l) => ({
    id: l.id,
    certNumber: l.certNumber,
    cardName: l.cardName,
    grade: l.grade,
    declaredValue: l.declaredValue,
  }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Inbound" title="Inbound shipment" subtitle={sh.dnNumber} actions={<ShipmentBadge status={sh.status} />} />

      <Card>
        <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <DetailField label="From tenant" value={sh.fromTenant.name} />
          <DetailField label="From store" value={sh.fromStore.name} />
          <DetailField label="Carrier / Tracking" value={`${sh.carrier ?? "—"} ${sh.tracking ? "· " + sh.tracking : ""}`} />
          <DetailField label="Declared value" value={money(sh.declaredValue)} />
          <DetailField label="Shipped" value={sh.shippedAt ? formatDate(sh.shippedAt) : "—"} />
          <DetailField label="Items" value={String(sh.items.length)} />
        </div>
        <a href={`/platform/inbound/${sh.id}/print`} target="_blank" className="mt-3 inline-block text-sm text-console hover:underline">
          Print DN / Packing List →
        </a>
      </Card>

      {sh.status === "SHIPPED" ? (
        <div>
          <h2 className="mb-2 text-sm font-semibold tracking-tight text-slate-700">Receive &amp; confirm</h2>
          <ReceivePanel shipmentId={sh.id} lines={lines} />
        </div>
      ) : (
        <Section title="Packing list">
          <table className="w-full text-sm">
            <THead>
              <tr>
                <TH>Card</TH>
                <TH>Cert</TH>
                <TH align="right">Declared</TH>
                <TH>Line</TH>
              </tr>
            </THead>
            <TBody>
              {sh.items.map((l) => (
                <TR key={l.id}>
                  <TD>
                    {l.cardName} <span className="text-xs text-slate-400">· {l.grade}</span>
                  </TD>
                  <TD className="font-mono text-xs text-slate-500">{l.certNumber}</TD>
                  <TD align="right">{money(l.declaredValue)}</TD>
                  <TD className="text-xs">{LINE_STATUS_LABEL[l.lineStatus] ?? l.lineStatus}</TD>
                </TR>
              ))}
            </TBody>
          </table>
        </Section>
      )}
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="mt-0.5 font-medium text-ink tabular-nums">{value}</div>
    </div>
  );
}
