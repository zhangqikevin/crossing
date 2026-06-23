import { prisma } from "@/lib/db";

// The HQ warehouse store is the destination for store→HQ transfers.
export async function getHqStore() {
  const s = await prisma.store.findFirst({ where: { isHqWarehouse: true }, include: { tenant: true } });
  if (!s) throw new Error("HQ warehouse store not seeded");
  return s;
}
