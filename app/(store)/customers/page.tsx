import { prisma } from "@/lib/db";
import { requireStoreUser, tenantScope } from "@/lib/tenant";
import { PageHeader } from "@/components/ui";
import CustomerDirectory, { type CustomerRow } from "@/components/CustomerDirectory";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const user = await requireStoreUser();
  const customers = await prisma.customer.findMany({
    where: tenantScope(user),
    include: { _count: { select: { acquisitions: true, sales: true } } },
    orderBy: { updatedAt: "desc" },
  });

  const rows: CustomerRow[] = customers.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    contact: c.contact,
    notes: c.notes,
    sells: c._count.acquisitions,
    buys: c._count.sales,
  }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Relationships" title="Customers" subtitle="Your buyers and sellers" />
      <CustomerDirectory customers={rows} />
    </div>
  );
}
