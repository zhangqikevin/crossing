import type { Prisma } from "@prisma/client";

// Delivery Note number generator: DN-<TENANT3>-<YYYYMMDD>-<seq>. dnNumber @unique is the real guard.
export async function nextDnNumber(tx: Prisma.TransactionClient, fromTenantName: string): Promise<string> {
  const short = fromTenantName.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "CRX";
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayCount = await tx.shipment.count({ where: { createdAt: { gte: startOfDay } } });
  const seq = String(todayCount + 1).padStart(4, "0");
  return `DN-${short}-${ymd}-${seq}`;
}
