import { prisma } from "@/lib/db";
import { requireOwner } from "@/lib/tenant";
import { parseTiers, DEFAULT_STRATEGY } from "@/lib/pricing";
import { PageHeader } from "@/components/ui";
import PricingStrategyForm, { type SavedStrategy } from "@/components/PricingStrategyForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireOwner();
  const s = user.tenantId
    ? await prisma.tenantPriceStrategy.findUnique({ where: { tenantId: user.tenantId } })
    : null;

  const saved: SavedStrategy = {
    mode: s?.mode ?? DEFAULT_STRATEGY.mode,
    buyDiscountPct: s?.buyDiscountPct ?? DEFAULT_STRATEGY.buyDiscountPct,
    tieredDiscounts: s ? parseTiers(s.tieredDiscounts) : DEFAULT_STRATEGY.tieredDiscounts,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Pricing strategy"
        subtitle={`${user.tenantName ?? ""} · Tune your buy overlay (owner only)`}
      />
      <PricingStrategyForm saved={saved} />
    </div>
  );
}
