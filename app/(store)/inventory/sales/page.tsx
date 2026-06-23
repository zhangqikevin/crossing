import { prisma } from "@/lib/db";
import { requireOwner, tenantScope } from "@/lib/tenant";
import { money, num } from "@/lib/format";
import { StatTile, Section, PageHeader, EmptyState, Card, THead, TH, TBody, TR, TD } from "@/components/ui";
import SalesExport, { type SaleRow } from "@/components/SalesExport";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;

export default async function SalesPage() {
  const user = await requireOwner(); // 店员 → /lookup

  const sold = await prisma.inventoryItem.findMany({
    where: { ...tenantScope(user), status: "SOLD", soldPrice: { not: null } },
    include: {
      card: true,
      store: { select: { id: true, name: true } },
      acquisition: { include: { user: { select: { id: true, name: true } } } },
    },
    orderBy: { outAt: "desc" },
  });

  const rows: SaleRow[] = sold.map((it) => {
    const soldP = it.soldPrice ?? 0;
    const margin = soldP - it.buyPrice;
    return {
      date: it.outAt ? it.outAt.toISOString().slice(0, 10) : "—",
      name: it.card?.name ?? "(not cached)",
      grade: it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—",
      cert: it.certNumber,
      store: it.store?.name ?? "—",
      buy: it.buyPrice,
      sold: soldP,
      margin,
      marginPct: soldP > 0 ? margin / soldP : 0,
      days: it.outAt ? Math.max(0, Math.round((+it.outAt - +it.inAt) / DAY)) : 0,
      clerk: it.acquisition?.user?.name ?? "—",
    };
  });

  const count = rows.length;
  const gmv = rows.reduce((s, r) => s + r.sold, 0);
  const totalMargin = rows.reduce((s, r) => s + r.margin, 0);
  const marginPct = gmv > 0 ? totalMargin / gmv : 0;
  const avgDays = count > 0 ? Math.round(rows.reduce((s, r) => s + r.days, 0) / count) : 0;

  // 每日 GMV（最多取最近 14 个有成交的自然日）
  const dayMap = new Map<string, number>();
  for (const r of rows) dayMap.set(r.date, (dayMap.get(r.date) ?? 0) + r.sold);
  const daily = [...dayMap.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-14);
  const maxDaily = daily.reduce((m, [, v]) => Math.max(m, v), 0);

  // 热销卡品
  const cardMap = new Map<string, { name: string; grade: string; count: number; gmv: number; margin: number }>();
  for (const r of rows) {
    const k = `${r.name}__${r.grade}`;
    const c = cardMap.get(k) ?? { name: r.name, grade: r.grade, count: 0, gmv: 0, margin: 0 };
    c.count += 1;
    c.gmv += r.sold;
    c.margin += r.margin;
    cardMap.set(k, c);
  }
  const topCards = [...cardMap.values()].sort((a, b) => b.gmv - a.gmv).slice(0, 6);

  // 门店 / 店员业绩
  const agg = (key: (r: SaleRow) => string) => {
    const m = new Map<string, { name: string; count: number; gmv: number; margin: number }>();
    for (const r of rows) {
      const name = key(r);
      const e = m.get(name) ?? { name, count: 0, gmv: 0, margin: 0 };
      e.count += 1;
      e.gmv += r.sold;
      e.margin += r.margin;
      m.set(name, e);
    }
    return [...m.values()].sort((a, b) => b.gmv - a.gmv);
  };
  const byStore = agg((r) => r.store);
  const byClerk = agg((r) => r.clerk);
  const pct = (m: number, g: number) => `${g > 0 ? ((m / g) * 100).toFixed(1) : "0"}%`;

  // 老板专属：定价兑现度
  const retailGapVals = sold
    .filter((it) => it.suggestedRetail != null && it.soldPrice != null)
    .map((it) => (it.soldPrice ?? 0) - (it.suggestedRetail ?? 0));
  const buyDisciplineVals = sold
    .filter((it) => it.acquisition?.suggestedBuy != null)
    .map((it) => (it.acquisition!.suggestedBuy ?? 0) - it.buyPrice);
  const avg = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Owner only"
        title="Sales"
        subtitle={`${user.tenantName ?? ""} · sales & margin`}
        actions={<SalesExport rows={rows} />}
      />

      {count === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-card">
          <EmptyState
            title="No sales yet"
            hint="Mark cards sold in Inventory and the numbers roll up here automatically."
            actionHref="/inventory"
            actionLabel="Go to Inventory"
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile icon="overview" label="Units sold" value={num(count)} delta={{ text: `Avg ${avgDays} days in stock`, tone: "muted" }} />
            <StatTile icon="sales" label="GMV" value={money(gmv)} delta={{ text: `${money(count > 0 ? gmv / count : 0)} / deal`, tone: "muted" }} />
            <StatTile
              icon="layers"
              label="Margin"
              value={money(totalMargin)}
              delta={{ text: totalMargin >= 0 ? "Profit" : "Loss", tone: totalMargin >= 0 ? "ok" : "danger" }}
            />
            <StatTile icon="overview" label="Margin %" value={`${(marginPct * 100).toFixed(1)}%`} delta={{ text: "blended", tone: "muted" }} />
          </div>

          {/* 每日销售额 + 定价兑现度 */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <div className="mb-3 text-sm font-semibold tracking-tight text-slate-700">Daily GMV</div>
              <div className="flex h-32 items-end gap-1.5">
                {daily.map(([d, v]) => (
                  <div key={d} className="group flex flex-1 flex-col items-center gap-1" title={`${d} · ${money(v)}`}>
                    <div
                      className="w-full rounded-t bg-gradient-to-t from-brand-600 to-brand-400 transition-opacity group-hover:opacity-80"
                      style={{ height: `${maxDaily > 0 ? Math.max(4, (v / maxDaily) * 100) : 0}%` }}
                    />
                    <div className="w-full truncate text-center text-[9px] text-slate-400">{d.slice(5)}</div>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <div className="mb-3 text-sm font-semibold tracking-tight text-slate-700">Pricing realization</div>
              <div className="space-y-3 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Actual vs suggested retail (avg)</div>
                  <div className={`text-lg font-semibold tabular-nums ${avg(retailGapVals) >= 0 ? "text-ok" : "text-danger"}`}>
                    {avg(retailGapVals) >= 0 ? "+" : ""}
                    {money(avg(retailGapVals))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Suggested buy − actual buy (avg; positive = bought cheaper)</div>
                  <div className={`text-lg font-semibold tabular-nums ${avg(buyDisciplineVals) >= 0 ? "text-ok" : "text-danger"}`}>
                    {avg(buyDisciplineVals) >= 0 ? "+" : ""}
                    {money(avg(buyDisciplineVals))}
                  </div>
                </div>
                <p className="text-xs text-slate-400">Shows how the layered pricing strategy holds up in real deals.</p>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Section title="Top cards">
              <PerfTable
                head={["Card", "Grade", "Sold", "GMV"]}
                rightFrom={2}
                rows={topCards.map((c) => [c.name, c.grade, num(c.count), money(c.gmv)])}
              />
            </Section>
            <Section title="By store">
              <PerfTable
                head={["Store", "Deals", "GMV", "Margin %"]}
                rightFrom={1}
                rows={byStore.map((s) => [s.name, num(s.count), money(s.gmv), pct(s.margin, s.gmv)])}
              />
            </Section>
            <Section title="By clerk">
              <PerfTable
                head={["Clerk", "Deals", "GMV", "Margin %"]}
                rightFrom={1}
                rows={byClerk.map((s) => [s.name, num(s.count), money(s.gmv), pct(s.margin, s.gmv)])}
              />
            </Section>
          </div>

          <Section title="Transactions">
            <table className="w-full text-sm">
              <THead>
                <tr>
                  <TH>Sold</TH>
                  <TH>Card</TH>
                  <TH>Grade</TH>
                  <TH>Store</TH>
                  <TH align="right">Buy</TH>
                  <TH align="right">Sold</TH>
                  <TH align="right">Margin</TH>
                  <TH align="right">Margin %</TH>
                  <TH align="right">Days</TH>
                  <TH>By</TH>
                </tr>
              </THead>
              <TBody>
                {rows.map((r, i) => (
                  <TR key={i}>
                    <TD className="text-xs text-slate-500">{r.date}</TD>
                    <TD className="font-medium text-ink">{r.name}</TD>
                    <TD>{r.grade}</TD>
                    <TD className="text-xs text-slate-500">{r.store}</TD>
                    <TD align="right">{money(r.buy)}</TD>
                    <TD align="right">{money(r.sold)}</TD>
                    <TD align="right" className={r.margin >= 0 ? "text-ok" : "text-danger"}>
                      {r.margin >= 0 ? "+" : ""}
                      {money(r.margin)}
                    </TD>
                    <TD align="right" className={r.margin >= 0 ? "text-slate-600" : "text-danger"}>
                      {(r.marginPct * 100).toFixed(1)}%
                    </TD>
                    <TD align="right" className="text-slate-500">
                      {r.days}
                    </TD>
                    <TD className="text-xs text-slate-500">{r.clerk}</TD>
                  </TR>
                ))}
              </TBody>
              <tfoot className="bg-slate-50 text-sm font-medium">
                <tr>
                  <td className="px-4 py-2.5 text-slate-600" colSpan={5}>
                    Total {count} deals
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-ink">{money(gmv)}</td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${totalMargin >= 0 ? "text-ok" : "text-danger"}`}>
                    {money(totalMargin)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">{(marginPct * 100).toFixed(1)}%</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </Section>
        </>
      )}
    </div>
  );
}

function PerfTable({ head, rows, rightFrom }: { head: string[]; rows: (string | number)[][]; rightFrom: number }) {
  return (
    <table className="w-full text-sm">
      <THead>
        <tr>
          {head.map((h, i) => (
            <TH key={i} align={i >= rightFrom ? "right" : "left"}>
              {h}
            </TH>
          ))}
        </tr>
      </THead>
      <TBody>
        {rows.map((r, i) => (
          <TR key={i}>
            {r.map((c, j) => (
              <TD key={j} align={j >= rightFrom ? "right" : "left"} className={j === 0 ? "font-medium text-ink" : undefined}>
                {c}
              </TD>
            ))}
          </TR>
        ))}
      </TBody>
    </table>
  );
}
