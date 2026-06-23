import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePlatformUser } from "@/lib/tenant";
import { money, formatDate } from "@/lib/format";
import { PageHeader, Section, ShipmentBadge, THead, TH, TBody, TR, TD, TableEmpty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function InboundPage() {
  await requirePlatformUser();
  const shipments = await prisma.shipment.findMany({
    include: { fromTenant: true, fromStore: true, _count: { select: { items: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Inbound" title="Inbound" subtitle="Shipments arriving at the HQ warehouse." />

      <Section title="Shipments">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>DN #</TH>
              <TH>From</TH>
              <TH align="right">Items</TH>
              <TH align="right">Declared</TH>
              <TH>Status</TH>
              <TH>Shipped</TH>
            </tr>
          </THead>
          <TBody>
            {shipments.map((s) => (
              <TR key={s.id} className={s.status === "SHIPPED" ? "bg-amber-50/50" : undefined}>
                <TD>
                  <Link href={`/platform/inbound/${s.id}`} className="font-mono text-xs text-console hover:underline">
                    {s.dnNumber}
                  </Link>
                </TD>
                <TD className="text-xs text-slate-600">
                  {s.fromTenant.name} / {s.fromStore.name}
                </TD>
                <TD align="right">{s._count.items}</TD>
                <TD align="right">{money(s.declaredValue)}</TD>
                <TD>
                  <ShipmentBadge status={s.status} />
                </TD>
                <TD className="text-xs text-slate-500">{s.shippedAt ? formatDate(s.shippedAt) : "—"}</TD>
              </TR>
            ))}
            {shipments.length === 0 && <TableEmpty colSpan={6}>No inbound shipments yet</TableEmpty>}
          </TBody>
        </table>
      </Section>
    </div>
  );
}
