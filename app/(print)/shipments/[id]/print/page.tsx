import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStoreUser } from "@/lib/tenant";
import PackingListPrint from "@/components/PackingListPrint";

export const dynamic = "force-dynamic";

export default async function ShipmentPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireStoreUser();
  const sh = await prisma.shipment.findUnique({
    where: { id },
    include: { items: true, fromTenant: true, fromStore: true, toStore: true },
  });
  if (!sh || sh.fromTenantId !== user.tenantId) notFound();

  return (
    <PackingListPrint
      dnNumber={sh.dnNumber}
      fromTenant={sh.fromTenant.name}
      fromStore={sh.fromStore.name}
      toStore={sh.toStore.name}
      carrier={sh.carrier}
      tracking={sh.tracking}
      declaredValue={sh.declaredValue}
      createdAt={sh.createdAt.toISOString()}
      shippedAt={sh.shippedAt?.toISOString() ?? null}
      lines={sh.items.map((l) => ({ certNumber: l.certNumber, cardName: l.cardName, grade: l.grade, declaredValue: l.declaredValue }))}
    />
  );
}
