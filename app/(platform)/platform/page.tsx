import { prisma } from "@/lib/db";
import { requirePlatformUser } from "@/lib/tenant";
import { money, num } from "@/lib/format";
import {
  StatTile,
  Section,
  PageHeader,
  Button,
  THead,
  TH,
  TBody,
  TR,
  TD,
  TableEmpty,
} from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PlatformOverviewPage() {
  await requirePlatformUser();

  const [tenants, stores, inStock, sold, acquisitions, lookups, retailAgg, activeListings, pendingInbound] =
    await Promise.all([
      prisma.tenant.count(),
      prisma.store.count(),
      prisma.inventoryItem.count({ where: { status: { in: ["IN_STOCK", "LISTED"] } } }),
      prisma.inventoryItem.findMany({ where: { status: "SOLD" }, select: { soldPrice: true, buyPrice: true } }),
      prisma.acquisition.count(),
      prisma.usageRecord.count({ where: { kind: "PRICE_LOOKUP" } }),
      prisma.inventoryItem.aggregate({ where: { status: { in: ["IN_STOCK", "LISTED"] } }, _sum: { suggestedRetail: true } }),
      prisma.marketplaceListing.count({ where: { status: "ACTIVE" } }),
      prisma.shipment.count({ where: { status: "SHIPPED" } }),
    ]);

  const gmv = sold.reduce((s, r) => s + (r.soldPrice ?? 0), 0);
  const margin = sold.reduce((s, r) => s + ((r.soldPrice ?? 0) - r.buyPrice), 0);
  const aggregateRetail = retailAgg._sum.suggestedRetail ?? 0;

  const recent = await prisma.inventoryItem.findMany({
    orderBy: { inAt: "desc" },
    take: 8,
    include: { card: true, tenant: true, store: true },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform"
        title="Platform Overview"
        subtitle="Cross-tenant operations at a glance"
        actions={
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-console">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-console opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-console" />
            </span>
            Live
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatTile icon="customers" label="Tenants" value={num(tenants)} delta={{ text: `${num(stores)} stores`, tone: "muted" }} />
        <StatTile icon="inventory" label="Total in stock" value={num(inStock)} delta={{ text: `${num(acquisitions)} cards acquired`, tone: "muted" }} />
        <StatTile icon="layers" label="Aggregate retail" value={money(aggregateRetail)} delta={{ text: "Est. across tenants", tone: "muted" }} />
        <StatTile icon="marketplace" label="Active listings" value={num(activeListings)} delta={{ text: "On marketplace", tone: "muted" }} />
        <StatTile icon="inbound" label="Pending inbound" value={num(pendingInbound)} delta={{ text: "Shipments in transit", tone: "muted" }} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon="sales" label="Total GMV" value={money(gmv)} delta={{ text: `Margin ${money(margin)}`, tone: margin >= 0 ? "ok" : "danger" }} />
        <StatTile icon="lookup" label="Lookups" value={num(lookups)} delta={{ text: "Metered per tenant", tone: "muted" }} />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button href="/platform/aggregate" surface="console">
          View aggregate inventory →
        </Button>
      </div>

      <Section title="Recent intake (cross-tenant)">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Grade</TH>
              <TH>Tenant / Store</TH>
              <TH align="right">Buy</TH>
              <TH align="right">Sugg. retail</TH>
            </tr>
          </THead>
          <TBody>
            {recent.map((it) => (
              <TR key={it.id}>
                <TD className="font-medium text-ink">{it.card?.name ?? "—"}</TD>
                <TD>{it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—"}</TD>
                <TD className="text-xs text-slate-500">
                  {it.tenant?.name} / {it.store?.name}
                </TD>
                <TD align="right">{money(it.buyPrice)}</TD>
                <TD align="right">{money(it.suggestedRetail)}</TD>
              </TR>
            ))}
            {recent.length === 0 && <TableEmpty colSpan={5}>No intake yet</TableEmpty>}
          </TBody>
        </table>
      </Section>
    </div>
  );
}
