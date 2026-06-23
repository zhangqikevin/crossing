import { prisma } from "@/lib/db";
import { requirePlatformUser } from "@/lib/tenant";
import { money, num, formatDate, relativeTime } from "@/lib/format";
import { StatTile, PageHeader } from "@/components/ui";
import PlatformMarketplaceTables, { type OrderRow } from "@/components/PlatformMarketplaceTables";

export const dynamic = "force-dynamic";

const grade = (c: { gradingCompany: string; gradeNumber: string } | null) => (c ? `${c.gradingCompany} ${c.gradeNumber}` : "—");

type OrderWithCard = {
  id: string;
  price: number;
  listing: { sellerTenant: { name: string }; inventoryItem: { certNumber: string; card: { name: string; gradingCompany: string; gradeNumber: string; category: string | null; brand: string | null; year: number | null; subject: string | null; variety: string | null } | null } };
  buyerTenant: { name: string };
};
function toOrderRow(o: OrderWithCard, when: string): OrderRow {
  const card = o.listing.inventoryItem.card;
  return {
    id: o.id,
    name: card?.name ?? "(card)",
    certNumber: o.listing.inventoryItem.certNumber,
    grade: grade(card),
    gradingCompany: card?.gradingCompany ?? null,
    gradeNumber: card?.gradeNumber ?? null,
    category: card?.category ?? null,
    brand: card?.brand ?? null,
    year: card?.year ?? null,
    subject: card?.subject ?? null,
    variety: card?.variety ?? null,
    sellerBuyer: `${o.listing.sellerTenant.name} → ${o.buyerTenant.name}`,
    price: o.price,
    when,
  };
}

export default async function PlatformMarketplacePage() {
  await requirePlatformUser();

  const [active, reserved, withdrawn, live, confirmed] = await Promise.all([
    prisma.marketplaceListing.count({ where: { status: "ACTIVE" } }),
    prisma.marketplaceListing.count({ where: { status: "RESERVED" } }),
    prisma.marketplaceListing.count({ where: { status: "WITHDRAWN" } }),
    prisma.marketplaceOrder.findMany({
      where: { status: "PENDING" },
      include: { buyerTenant: true, listing: { include: { sellerTenant: true, inventoryItem: { include: { card: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.marketplaceOrder.findMany({
      where: { status: "CONFIRMED" },
      include: { buyerTenant: true, listing: { include: { sellerTenant: true, inventoryItem: { include: { card: true } } } } },
      orderBy: { decidedAt: "desc" },
      take: 20,
    }),
  ]);

  const gmv = confirmed.reduce((s, o) => s + o.price, 0);
  const liveRows = live.map((o) => toOrderRow(o as OrderWithCard, relativeTime(o.createdAt)));
  const transferRows = confirmed.map((o) => toOrderRow(o as OrderWithCard, o.decidedAt ? formatDate(o.decidedAt) : "—"));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Marketplace" title="Marketplace" subtitle="Cross-tenant To-B liquidity · oversight." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon="marketplace" label="Active listings" value={num(active)} />
        <StatTile icon="overview" label="Reserved" value={num(reserved)} />
        <StatTile icon="sales" label="Confirmed GMV" value={money(gmv)} delta={{ text: `${num(confirmed.length)} transfers`, tone: "ok" }} />
        <StatTile icon="layers" label="Withdrawn" value={num(withdrawn)} />
      </div>

      <PlatformMarketplaceTables live={liveRows} transfers={transferRows} />
    </div>
  );
}
