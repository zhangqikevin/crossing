import { prisma } from "@/lib/db";
import { requirePlatformUser } from "@/lib/tenant";
import { money, num } from "@/lib/format";
import { StatTile, Section, PageHeader, TenantTypeBadge, THead, TH, TBody, TR, TD, TableEmpty } from "@/components/ui";
import AggregateHeatmap, { type AggCard } from "@/components/AggregateHeatmap";

export const dynamic = "force-dynamic";

// Legend swatches (heatmap colors live in AggregateHeatmap).
const RAMP = ["#ede9fe", "#ddd6fe", "#c4b5fd", "#a78bfa", "#8b5cf6"];

export default async function AggregatePage() {
  await requirePlatformUser();

  const items = await prisma.inventoryItem.findMany({
    where: { status: { in: ["IN_STOCK", "LISTED"] } },
    include: { card: true, tenant: true },
  });

  // 按卡品聚合（带规格字段供筛选/搜索）
  type Agg = AggCard & { byTenant: Map<string, number> };
  const cardMap = new Map<string, Agg>();
  for (const it of items) {
    const key = it.cardId ?? it.certNumber;
    let a = cardMap.get(key);
    if (!a) {
      a = {
        key,
        name: it.card?.name ?? "(not cached)",
        certNumber: it.certNumber,
        grade: it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—",
        gradingCompany: it.card?.gradingCompany ?? null,
        gradeNumber: it.card?.gradeNumber ?? null,
        category: it.card?.category ?? null,
        brand: it.card?.brand ?? null,
        year: it.card?.year ?? null,
        subject: it.card?.subject ?? null,
        variety: it.card?.variety ?? null,
        count: 0,
        retail: 0,
        byTenant: new Map(),
      };
      cardMap.set(key, a);
    }
    a.count += 1;
    a.retail += it.suggestedRetail ?? 0;
    const tn = it.tenant?.name ?? "—";
    a.byTenant.set(tn, (a.byTenant.get(tn) ?? 0) + 1);
  }
  const cards = [...cardMap.values()].sort((a, b) => b.count - a.count);
  const maxCount = cards.reduce((m, c) => Math.max(m, c.count), 0);

  // 按租户供给
  type T = { name: string; type: string; count: number; cost: number; retail: number };
  const tMap = new Map<string, T>();
  for (const it of items) {
    let t = tMap.get(it.tenantId);
    if (!t) {
      t = { name: it.tenant?.name ?? "—", type: it.tenant?.type ?? "", count: 0, cost: 0, retail: 0 };
      tMap.set(it.tenantId, t);
    }
    t.count += 1;
    t.cost += it.buyPrice;
    t.retail += it.suggestedRetail ?? 0;
  }
  const tenants = [...tMap.values()].sort((a, b) => b.count - a.count);
  const totalRetail = items.reduce((s, it) => s + (it.suggestedRetail ?? 0), 0);

  // 计量
  const usage = await prisma.usageRecord.groupBy({ by: ["tenantId"], _count: { _all: true }, _sum: { tokens: true } });
  const allTenants = await prisma.tenant.findMany();
  const tenantName = (id: string) => allTenants.find((t) => t.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Aggregate"
        title="Aggregate Inventory"
        subtitle="Every participating store's inventory rolls into the platform — this combined supply is the foundation for a B2B / B2C marketplace."
      />

      <div className="grid grid-cols-3 gap-4">
        <StatTile icon="inventory" label="Total in stock" value={num(items.length)} />
        <StatTile icon="customers" label="Contributing tenants" value={num(tenants.length)} />
        <StatTile icon="sales" label="Est. total retail" value={money(totalRetail)} />
      </div>

      {/* 供给热力图 */}
      <Section
        title="Supply heatmap (by card stock density)"
        actions={
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            Low
            {RAMP.map((c) => (
              <span key={c} className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: c }} />
            ))}
            High
          </div>
        }
      >
        <AggregateHeatmap cards={cards} maxCount={maxCount} />
      </Section>

      <Section title="Supply by tenant">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Tenant</TH>
              <TH>Type</TH>
              <TH align="right">In stock</TH>
              <TH align="right">Total cost</TH>
              <TH align="right">Est. retail</TH>
            </tr>
          </THead>
          <TBody>
            {tenants.map((t, i) => (
              <TR key={i}>
                <TD className="font-medium text-ink">{t.name}</TD>
                <TD>
                  <TenantTypeBadge type={t.type} />
                </TD>
                <TD align="right">{num(t.count)}</TD>
                <TD align="right">{money(t.cost)}</TD>
                <TD align="right">{money(t.retail)}</TD>
              </TR>
            ))}
            {tenants.length === 0 && <TableEmpty colSpan={5}>No supply yet</TableEmpty>}
          </TBody>
        </table>
      </Section>

      <Section title="Metering · lookups by tenant">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Tenant</TH>
              <TH align="right">Lookups</TH>
              <TH align="right">Tokens (placeholder)</TH>
            </tr>
          </THead>
          <TBody>
            {usage.map((u) => (
              <TR key={u.tenantId}>
                <TD className="font-medium text-ink">{tenantName(u.tenantId)}</TD>
                <TD align="right">{num(u._count._all)}</TD>
                <TD align="right">{num(u._sum.tokens ?? 0)}</TD>
              </TR>
            ))}
            {usage.length === 0 && <TableEmpty colSpan={3}>No lookups yet</TableEmpty>}
          </TBody>
        </table>
        <p className="px-4 py-2 text-xs text-slate-400">
          P1 pricing is deterministic; tokens log as 0. Real consumption accrues per tenant once AI pricing ships.
        </p>
      </Section>
    </div>
  );
}
