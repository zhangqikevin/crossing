import { prisma } from "@/lib/db";
import { requirePlatformUser } from "@/lib/tenant";
import { getHqStore } from "@/lib/hq";
import { money, num } from "@/lib/format";
import { StatTile, PageHeader } from "@/components/ui";
import HqInventoryTable, { type HqRow } from "@/components/HqInventoryTable";

export const dynamic = "force-dynamic";

export default async function HqInventoryPage() {
  await requirePlatformUser();
  const hqStore = await getHqStore();

  const [items, receivedShipments, stores] = await Promise.all([
    prisma.inventoryItem.findMany({ where: { storeId: hqStore.id }, include: { card: true }, orderBy: { updatedAt: "desc" } }),
    prisma.shipment.count({ where: { status: { in: ["RECEIVED", "DISCREPANCY"] } } }),
    prisma.store.findMany({ select: { id: true, name: true } }),
  ]);
  const storeName = (id: string | null) => (id ? stores.find((s) => s.id === id)?.name ?? "—" : "—");

  const inStock = items.filter((i) => i.status !== "SOLD");
  const cost = inStock.reduce((s, i) => s + i.buyPrice, 0);

  const rows: HqRow[] = items.map((it) => ({
    id: it.id,
    name: it.card?.name ?? "(card not cached)",
    certNumber: it.certNumber,
    grade: it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—",
    gradingCompany: it.card?.gradingCompany ?? null,
    gradeNumber: it.card?.gradeNumber ?? null,
    category: it.card?.category ?? null,
    brand: it.card?.brand ?? null,
    year: it.card?.year ?? null,
    subject: it.card?.subject ?? null,
    variety: it.card?.variety ?? null,
    imageUrl: it.card?.imageUrl ?? null,
    cost: it.buyPrice,
    status: it.status,
    origin: storeName(it.originStoreId),
  }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="HQ warehouse" title="HQ Inventory" subtitle={`${hqStore.name} — stock received from stores.`} />

      <div className="grid grid-cols-3 gap-4">
        <StatTile icon="inventory" label="HQ in stock" value={num(inStock.length)} />
        <StatTile icon="layers" label="HQ total cost" value={money(cost)} />
        <StatTile icon="inbound" label="Received shipments" value={num(receivedShipments)} />
      </div>

      <HqInventoryTable rows={rows} />
    </div>
  );
}
