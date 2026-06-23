import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireStoreUser } from "@/lib/tenant";
import { money, formatDate } from "@/lib/format";
import {
  StatTile,
  PageHeader,
  Section,
  ShipmentBadge,
  EmptyState,
  Button,
  THead,
  TH,
  TBody,
  TR,
  TD,
} from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ShipmentsPage() {
  const user = await requireStoreUser();
  const shipments = await prisma.shipment.findMany({
    where: { fromTenantId: user.tenantId ?? "__no_tenant__" },
    include: { _count: { select: { items: true } } },
    orderBy: { createdAt: "desc" },
  });

  const inTransit = shipments.filter((s) => s.status === "SHIPPED").length;
  const received = shipments.filter((s) => s.status === "RECEIVED" || s.status === "DISCREPANCY").length;
  const drafts = shipments.filter((s) => s.status === "DRAFT").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Transfers"
        title="Shipments"
        subtitle={`${user.tenantName ?? ""} · Pack & ship to HQ`}
        actions={
          <Button href="/shipments/new">New shipment</Button>
        }
      />

      <div className="grid grid-cols-3 gap-4">
        <StatTile icon="shipments" label="In transit" value={String(inTransit)} />
        <StatTile icon="inbound" label="Received" value={String(received)} />
        <StatTile icon="overview" label="Drafts" value={String(drafts)} />
      </div>

      <Section title="All shipments">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>DN #</TH>
              <TH align="right">Items</TH>
              <TH align="right">Declared</TH>
              <TH>Carrier / Tracking</TH>
              <TH>Status</TH>
              <TH>Created</TH>
            </tr>
          </THead>
          <TBody>
            {shipments.map((s) => (
              <TR key={s.id}>
                <TD>
                  <Link href={`/shipments/${s.id}`} className="font-mono text-xs text-brand hover:underline">
                    {s.dnNumber}
                  </Link>
                </TD>
                <TD align="right">{s._count.items}</TD>
                <TD align="right">{money(s.declaredValue)}</TD>
                <TD className="text-xs text-slate-500">
                  {s.carrier ?? "—"} {s.tracking ? `· ${s.tracking}` : ""}
                </TD>
                <TD>
                  <ShipmentBadge status={s.status} />
                </TD>
                <TD className="text-xs text-slate-500">{formatDate(s.createdAt)}</TD>
              </TR>
            ))}
            {shipments.length === 0 && (
              <tr>
                <td colSpan={6} className="p-0">
                  <EmptyState
                    title="No shipments yet"
                    hint="Select in-stock cards and pack a batch to HQ."
                    actionHref="/shipments/new"
                    actionLabel="New shipment"
                  />
                </td>
              </tr>
            )}
          </TBody>
        </table>
      </Section>
    </div>
  );
}
