import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStoreUser } from "@/lib/tenant";
import { money, formatDate, LINE_STATUS_LABEL } from "@/lib/format";
import { Card, Section, PageHeader, ShipmentBadge, Button, THead, TH, TBody, TR, TD } from "@/components/ui";
import { CardThumb } from "@/components/CardThumb";
import ShipmentActions from "@/components/ShipmentActions";

export const dynamic = "force-dynamic";

export default async function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireStoreUser();
  const sh = await prisma.shipment.findUnique({
    where: { id },
    include: { items: { include: { inventoryItem: { include: { card: true } } } }, fromStore: true, toStore: true, createdBy: true },
  });
  if (!sh || sh.fromTenantId !== user.tenantId) notFound();

  const showLine = sh.status !== "DRAFT" && sh.status !== "SHIPPED";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Delivery note"
        title={sh.dnNumber}
        subtitle={`${sh.fromStore.name} → ${sh.toStore.name}`}
        actions={<ShipmentBadge status={sh.status} />}
      />

      <Card>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          <DetailField label="DN #" value={sh.dnNumber} mono />
          <DetailField label="From" value={sh.fromStore.name} />
          <DetailField label="To" value={sh.toStore.name} />
          <DetailField label="Declared value" value={money(sh.declaredValue)} tabular />
          <DetailField label="Carrier" value={sh.carrier ?? "—"} />
          <DetailField label="Tracking" value={sh.tracking ?? "—"} mono />
          <DetailField label="Created" value={`${formatDate(sh.createdAt)} · ${sh.createdBy.name}`} />
          <DetailField label="Shipped" value={sh.shippedAt ? formatDate(sh.shippedAt) : "—"} />
        </div>
      </Card>

      {sh.status === "DRAFT" && (
        <ShipmentActions shipmentId={sh.id} printHref={`/shipments/${sh.id}/print`} />
      )}
      {sh.status !== "DRAFT" && (
        <Button variant="secondary" href={`/shipments/${sh.id}/print`} target="_blank">
          Print DN / Packing List
        </Button>
      )}

      <Section title="Packing list">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Grade</TH>
              <TH>Cert</TH>
              <TH align="right">Declared</TH>
              {showLine && <TH>Line</TH>}
            </tr>
          </THead>
          <TBody>
            {sh.items.map((l) => (
              <TR key={l.id}>
                <TD>
                  <div className="flex items-center gap-2">
                    <CardThumb src={l.inventoryItem?.card?.imageUrl} alt={l.cardName} className="h-10 w-7" />
                    <span className="font-medium text-ink">{l.cardName}</span>
                  </div>
                </TD>
                <TD>{l.grade}</TD>
                <TD className="font-mono text-xs text-slate-500">{l.certNumber}</TD>
                <TD align="right">{money(l.declaredValue)}</TD>
                {showLine && (
                  <TD className="text-xs">{LINE_STATUS_LABEL[l.lineStatus] ?? l.lineStatus}</TD>
                )}
              </TR>
            ))}
          </TBody>
          <tfoot className="bg-slate-50 text-sm font-medium">
            <tr>
              <td className="px-4 py-2.5 text-slate-600" colSpan={3}>
                Total {sh.items.length} items
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums text-ink">{money(sh.declaredValue)}</td>
              {showLine && <td />}
            </tr>
          </tfoot>
        </table>
      </Section>
    </div>
  );
}

function DetailField({ label, value, mono, tabular }: { label: string; value: string; mono?: boolean; tabular?: boolean }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`mt-0.5 text-sm text-ink ${mono ? "font-mono text-xs" : ""} ${tabular ? "tabular-nums" : ""}`}>{value}</div>
    </div>
  );
}
