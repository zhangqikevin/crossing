import { prisma } from "@/lib/db";
import { requireStoreUser } from "@/lib/tenant";
import { money } from "@/lib/format";
import {
  PageHeader,
  Section,
  MarketplaceStatusBadge,
  TenantTypeBadge,
  EmptyState,
  THead,
  TH,
  TBody,
  TR,
  TD,
  TableEmpty,
} from "@/components/ui";
import { CardThumb } from "@/components/CardThumb";
import { MarketplaceActionButton } from "@/components/MarketplaceActionButton";
import { MarketplaceTabs } from "@/components/MarketplaceTabs";

export const dynamic = "force-dynamic";

const grade = (c: { gradingCompany: string; gradeNumber: string } | null) => (c ? `${c.gradingCompany} ${c.gradeNumber}` : "—");

export default async function MyListingsPage() {
  const user = await requireStoreUser();
  const me = user.tenantId ?? "__no_tenant__";

  const [myListings, incoming, purchases] = await Promise.all([
    prisma.marketplaceListing.findMany({
      where: { sellerTenantId: me, status: { in: ["ACTIVE", "RESERVED", "SOLD"] } },
      include: { inventoryItem: { include: { card: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.marketplaceOrder.findMany({
      where: { status: "PENDING", listing: { sellerTenantId: me } },
      include: { buyerTenant: true, listing: { include: { inventoryItem: { include: { card: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.marketplaceOrder.findMany({
      where: { buyerTenantId: me },
      include: { listing: { include: { inventoryItem: { include: { card: true } }, sellerTenant: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="To-B liquidity"
        title="My Listings"
        subtitle="Your marketplace supply, incoming orders, and purchases"
        actions={<MarketplaceTabs active="listings" />}
      />

      <Section title="Incoming orders">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Buyer</TH>
              <TH align="right">Price</TH>
              <TH align="right">Actions</TH>
            </tr>
          </THead>
          <TBody>
            {incoming.map((o) => (
              <TR key={o.id}>
                <TD>
                  <div className="flex items-center gap-2">
                    <CardThumb src={o.listing.inventoryItem.card?.imageUrl} alt={o.listing.inventoryItem.card?.name} className="h-9 w-6" />
                    <span className="font-medium text-ink">
                      {o.listing.inventoryItem.card?.name ?? "(card)"}{" "}
                      <span className="text-xs font-normal text-slate-400">· {grade(o.listing.inventoryItem.card)}</span>
                    </span>
                  </div>
                </TD>
                <TD>
                  <div className="flex items-center gap-1.5">
                    <TenantTypeBadge type={o.buyerTenant.type} />
                    <span className="text-xs text-slate-600">{o.buyerTenant.name}</span>
                  </div>
                </TD>
                <TD align="right">{money(o.price)}</TD>
                <TD align="right">
                  <div className="inline-flex gap-2">
                    <MarketplaceActionButton kind="confirm" id={o.id} label="Confirm sale" tone="primary" />
                    <MarketplaceActionButton kind="cancel" id={o.id} label="Reject" tone="ghost" />
                  </div>
                </TD>
              </TR>
            ))}
            {incoming.length === 0 && <TableEmpty colSpan={4}>No incoming orders</TableEmpty>}
          </TBody>
        </table>
      </Section>

      <Section title="My listings">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Grade</TH>
              <TH align="right">Ask</TH>
              <TH>Status</TH>
              <TH align="right"> </TH>
            </tr>
          </THead>
          <TBody>
            {myListings.map((l) => (
              <TR key={l.id}>
                <TD>
                  <div className="flex items-center gap-2">
                    <CardThumb src={l.inventoryItem.card?.imageUrl} alt={l.inventoryItem.card?.name} className="h-9 w-6" />
                    <span className="font-medium text-ink">{l.inventoryItem.card?.name ?? "(card)"}</span>
                  </div>
                </TD>
                <TD>{grade(l.inventoryItem.card)}</TD>
                <TD align="right">{money(l.askPrice)}</TD>
                <TD>
                  <MarketplaceStatusBadge status={l.status} />
                </TD>
                <TD align="right">
                  {l.status === "ACTIVE" && <MarketplaceActionButton kind="withdraw" id={l.id} label="Withdraw" tone="ghost" />}
                </TD>
              </TR>
            ))}
            {myListings.length === 0 && (
              <tr>
                <td colSpan={5} className="p-0">
                  <EmptyState
                    title="No listings yet"
                    hint="List an in-stock card from Inventory to sell it into the shared pool."
                    actionHref="/inventory"
                    actionLabel="Go to Inventory"
                  />
                </td>
              </tr>
            )}
          </TBody>
        </table>
      </Section>

      <Section title="My purchases">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Seller</TH>
              <TH align="right">Price</TH>
              <TH>Status</TH>
              <TH align="right"> </TH>
            </tr>
          </THead>
          <TBody>
            {purchases.map((o) => (
              <TR key={o.id}>
                <TD>
                  <div className="flex items-center gap-2">
                    <CardThumb src={o.listing.inventoryItem.card?.imageUrl} alt={o.listing.inventoryItem.card?.name} className="h-9 w-6" />
                    <span className="font-medium text-ink">{o.listing.inventoryItem.card?.name ?? "(card)"}</span>
                  </div>
                </TD>
                <TD className="text-xs text-slate-600">{o.listing.sellerTenant.name}</TD>
                <TD align="right">{money(o.price)}</TD>
                <TD>
                  <MarketplaceStatusBadge status={o.status} />
                </TD>
                <TD align="right">
                  {o.status === "PENDING" && <MarketplaceActionButton kind="cancel" id={o.id} label="Cancel" tone="ghost" />}
                </TD>
              </TR>
            ))}
            {purchases.length === 0 && <TableEmpty colSpan={5}>No purchases yet</TableEmpty>}
          </TBody>
        </table>
      </Section>
    </div>
  );
}
