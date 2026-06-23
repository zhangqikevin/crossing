import { prisma } from "@/lib/db";
import { requireStoreUser, tenantScope } from "@/lib/tenant";
import { money } from "@/lib/format";
import { StatTile, PageHeader } from "@/components/ui";
import InventoryTable, { type InvRow } from "@/components/InventoryTable";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const user = await requireStoreUser();

  const items = await prisma.inventoryItem.findMany({
    where: tenantScope(user),
    include: { card: true, store: true },
    orderBy: { updatedAt: "desc" },
  });

  const rows: InvRow[] = items.map((it) => ({
    id: it.id,
    cardId: it.cardId,
    certNumber: it.certNumber,
    name: it.card?.name ?? "(card name not cached)",
    grade: it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—",
    gradingCompany: it.card?.gradingCompany ?? null,
    gradeNumber: it.card?.gradeNumber ?? null,
    category: it.card?.category ?? null,
    brand: it.card?.brand ?? null,
    year: it.card?.year ?? null,
    subject: it.card?.subject ?? null,
    variety: it.card?.variety ?? null,
    imageUrl: it.card?.imageUrl ?? null,
    buyPrice: it.buyPrice,
    suggestedRetail: it.suggestedRetail,
    soldPrice: it.soldPrice,
    status: it.status,
    shareScope: it.shareScope,
    storeName: it.store?.name ?? "—",
    inAt: it.inAt.toISOString(),
  }));

  const inStock = rows.filter((r) => r.status === "IN_STOCK" || r.status === "LISTED");
  const cost = inStock.reduce((s, r) => s + r.buyPrice, 0);
  const retail = inStock.reduce((s, r) => s + (r.suggestedRetail ?? 0), 0);
  const soldCount = rows.filter((r) => r.status === "SOLD").length;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Cloud inventory" title="Inventory" subtitle={user.tenantName ?? undefined} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon="inventory" label="In stock" value={String(inStock.length)} />
        <StatTile icon="layers" label="Total cost" value={money(cost)} />
        <StatTile icon="sales" label="Est. retail" value={money(retail)} delta={{ text: "potential", tone: "muted" }} />
        <StatTile icon="overview" label="Sold" value={String(soldCount)} />
      </div>

      <InventoryTable rows={rows} />
    </div>
  );
}
