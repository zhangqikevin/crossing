import { prisma } from "@/lib/db";
import { requireStoreUser } from "@/lib/tenant";
import { computeChangePct } from "@/lib/pokeprice";
import { money, num } from "@/lib/format";
import { PageHeader, StatTile, EmptyState } from "@/components/ui";
import MarketplaceBrowse, { type BrowseListing } from "@/components/MarketplaceBrowse";
import { MarketplaceTabs } from "@/components/MarketplaceTabs";

export const dynamic = "force-dynamic";

export default async function MarketplacePage() {
  const user = await requireStoreUser();
  // Marketplace = the pooled supply across ALL stores' active listings (incl. your own).
  const listings = await prisma.marketplaceListing.findMany({
    where: { status: "ACTIVE" },
    include: { inventoryItem: { include: { card: true } }, sellerTenant: true },
    orderBy: { createdAt: "desc" },
  });

  const rows: BrowseListing[] = listings.map((l) => {
    const card = l.inventoryItem.card;
    return {
      id: l.id,
      askPrice: l.askPrice,
      name: card?.name ?? "(card not cached)",
      certNumber: l.inventoryItem.certNumber,
      grade: card ? `${card.gradingCompany} ${card.gradeNumber}` : "—",
      gradingCompany: card?.gradingCompany ?? null,
      gradeNumber: card?.gradeNumber ?? null,
      category: card?.category ?? null,
      brand: card?.brand ?? null,
      year: card?.year ?? null,
      subject: card?.subject ?? null,
      variety: card?.variety ?? null,
      imageUrl: card?.imageUrl ?? null,
      sellerName: l.sellerTenant.name,
      sellerType: l.sellerTenant.type,
      isOwn: l.sellerTenantId === user.tenantId,
      changePct: computeChangePct(card?.altValue ?? null, card?.altValuePrev ?? null),
    };
  });

  const sellers = new Set(rows.map((r) => r.sellerName)).size;
  const totalAsk = rows.reduce((s, r) => s + r.askPrice, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="To-B liquidity"
        title="Marketplace"
        subtitle="Shared supply across stores · buy together, sell together"
        actions={<MarketplaceTabs active="browse" />}
      />
      <div className="grid grid-cols-3 gap-4">
        <StatTile icon="marketplace" label="Active listings" value={num(rows.length)} />
        <StatTile icon="customers" label="Selling stores" value={num(sellers)} />
        <StatTile icon="sales" label="Est. total ask" value={money(totalAsk)} />
      </div>
      {rows.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-card">
          <EmptyState title="No active listings yet" hint="Listed cards from every store show up here." />
        </div>
      ) : (
        <MarketplaceBrowse listings={rows} />
      )}
    </div>
  );
}
