import { prisma } from "@/lib/db";
import { requireStoreUser, tenantScope } from "@/lib/tenant";
import { PageHeader } from "@/components/ui";
import ShipmentBuilder, { type CandidateItem } from "@/components/ShipmentBuilder";

export const dynamic = "force-dynamic";

export default async function NewShipmentPage() {
  const user = await requireStoreUser();
  const items = await prisma.inventoryItem.findMany({
    where: { ...tenantScope(user), ...(user.storeId ? { storeId: user.storeId } : {}), status: "IN_STOCK" },
    include: { card: true },
    orderBy: { inAt: "desc" },
  });

  const candidates: CandidateItem[] = items.map((it) => ({
    id: it.id,
    certNumber: it.certNumber,
    name: it.card?.name ?? "(card not cached)",
    grade: it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—",
    buyPrice: it.buyPrice,
    imageUrl: it.card?.imageUrl ?? null,
  }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Transfers" title="New shipment" subtitle="Select in-stock cards to pack and ship to HQ" />
      <ShipmentBuilder items={candidates} />
    </div>
  );
}
