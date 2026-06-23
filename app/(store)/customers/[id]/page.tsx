import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireStoreUser } from "@/lib/tenant";
import { money } from "@/lib/format";
import { Card, StatTile, Section, PageHeader, CustomerTypeBadge, THead, TH, TBody, TR, TD, TableEmpty } from "@/components/ui";
import { CardThumb } from "@/components/CardThumb";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireStoreUser();

  const scopeTenant = user.tenantId ?? "__no_tenant__";
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      acquisitions: { where: { tenantId: scopeTenant }, include: { card: true } },
      sales: { where: { tenantId: scopeTenant }, include: { card: true } },
    },
  });
  if (!customer || customer.tenantId !== user.tenantId) notFound();

  const paidOut = customer.acquisitions.reduce((s, a) => s + a.actualBuy, 0);
  const spent = customer.sales.reduce((s, it) => s + (it.soldPrice ?? 0), 0);

  type Tx = { date: number; dir: "Sold to store" | "Bought"; name: string; grade: string; amount: number; img: string | null };
  const txns: Tx[] = [
    ...customer.acquisitions.map((a) => ({
      date: +a.createdAt,
      dir: "Sold to store" as const,
      name: a.card?.name ?? "(card not cached)",
      grade: a.card ? `${a.card.gradingCompany} ${a.card.gradeNumber}` : "—",
      amount: a.actualBuy,
      img: a.card?.imageUrl ?? null,
    })),
    ...customer.sales.map((it) => ({
      date: +(it.outAt ?? it.updatedAt),
      dir: "Bought" as const,
      name: it.card?.name ?? "(card not cached)",
      grade: it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—",
      amount: it.soldPrice ?? 0,
      img: it.card?.imageUrl ?? null,
    })),
  ].sort((a, b) => b.date - a.date);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Customer" title={customer.name} subtitle="Lifetime activity with this store" />

      <Card>
        <div className="flex items-center gap-3">
          <CustomerTypeBadge type={customer.type} />
          <span className="text-sm text-slate-600">{customer.contact ?? "No contact on file"}</span>
        </div>
        {customer.notes && <p className="mt-2 text-sm text-slate-500">{customer.notes}</p>}
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon="inbound" label="Cards sold to us" value={String(customer.acquisitions.length)} />
        <StatTile icon="layers" label="Total paid out" value={money(paidOut)} />
        <StatTile icon="sales" label="Cards bought from us" value={String(customer.sales.length)} />
        <StatTile icon="overview" label="Total spent" value={money(spent)} />
      </div>

      <Section title="Transaction history">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Card</TH>
              <TH>Grade</TH>
              <TH>Direction</TH>
              <TH align="right">Amount</TH>
            </tr>
          </THead>
          <TBody>
            {txns.map((t, i) => (
              <TR key={i}>
                <TD>
                  <div className="flex items-center gap-2">
                    <CardThumb src={t.img} alt={t.name} className="h-10 w-7" />
                    <span className="font-medium text-ink">{t.name}</span>
                  </div>
                </TD>
                <TD>{t.grade}</TD>
                <TD>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      t.dir === "Sold to store" ? "bg-emerald-50 text-emerald-700" : "bg-brand-50 text-brand-700"
                    }`}
                  >
                    {t.dir}
                  </span>
                </TD>
                <TD align="right">{money(t.amount)}</TD>
              </TR>
            ))}
            {txns.length === 0 && <TableEmpty colSpan={4}>No transactions yet</TableEmpty>}
          </TBody>
        </table>
      </Section>
    </div>
  );
}
