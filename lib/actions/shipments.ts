"use server";

import { prisma } from "@/lib/db";
import { requireStoreUser, requirePlatformUser, tenantScope } from "@/lib/tenant";
import { getHqStore } from "@/lib/hq";
import { nextDnNumber } from "@/lib/dn";
import { audit } from "@/lib/usage";

type Result<T = {}> = ({ ok: true } & T) | { ok: false; error: string };

// Store packs a batch of IN_STOCK items into a new DRAFT shipment (DN + packing list).
export async function createShipment(input: {
  inventoryItemIds: string[];
  carrier?: string;
  tracking?: string;
  note?: string;
}): Promise<Result<{ id: string; dnNumber: string }>> {
  const user = await requireStoreUser();
  if (!user.tenantId) return { ok: false, error: "Platform ops cannot create shipments" };
  const hqStore = await getHqStore();

  const run = (): Promise<Result<{ id: string; dnNumber: string }>> =>
    prisma.$transaction(async (tx) => {
      const items = await tx.inventoryItem.findMany({
        where: {
          id: { in: input.inventoryItemIds },
          ...tenantScope(user),
          ...(user.storeId ? { storeId: user.storeId } : {}),
          status: "IN_STOCK",
        },
        include: { card: true },
      });
      if (items.length === 0) return { ok: false as const, error: "No eligible in-stock items selected" };
      if (items.length !== input.inventoryItemIds.length)
        return { ok: false as const, error: "Some items are no longer in stock (sold or already in transit)" };

      const dnNumber = await nextDnNumber(tx, user.tenantName ?? "Crossing");
      const declaredValue = items.reduce((s, it) => s + it.buyPrice, 0);
      const shipment = await tx.shipment.create({
        data: {
          dnNumber,
          status: "DRAFT",
          fromTenantId: user.tenantId!,
          fromStoreId: items[0].storeId,
          toStoreId: hqStore.id,
          carrier: input.carrier ?? null,
          tracking: input.tracking ?? null,
          note: input.note ?? null,
          declaredValue,
          itemCount: items.length,
          createdById: user.id,
          items: {
            create: items.map((it) => ({
              inventoryItemId: it.id,
              certNumber: it.certNumber,
              cardName: it.card?.name ?? "(uncached card)",
              grade: it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—",
              declaredValue: it.buyPrice,
            })),
          },
        },
      });
      const locked = await tx.inventoryItem.updateMany({
        where: { id: { in: items.map((i) => i.id) }, status: "IN_STOCK" },
        data: { status: "IN_TRANSIT" },
      });
      if (locked.count !== items.length) throw new Error("Race: an item changed state — retry");
      await audit(user.tenantId, user.id, "SHIPMENT_CREATE", `${dnNumber} x${items.length} $${declaredValue}`);
      return { ok: true as const, id: shipment.id, dnNumber };
    });

  try {
    return await run();
  } catch (e: unknown) {
    // DN collision (P2002) or race — retry once
    if (e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "P2002") {
      return run();
    }
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create shipment" };
  }
}

export async function markShipped(input: {
  shipmentId: string;
  carrier?: string;
  tracking: string;
}): Promise<Result> {
  const user = await requireStoreUser();
  if (!input.tracking?.trim()) return { ok: false, error: "Tracking number is required" };
  // 原子条件更新：只在 DRAFT 状态下转 SHIPPED（防 cancel/ship 竞态）
  const r = await prisma.shipment.updateMany({
    where: { id: input.shipmentId, fromTenantId: user.tenantId ?? "__no_tenant__", status: "DRAFT" },
    data: { status: "SHIPPED", shippedAt: new Date(), carrier: input.carrier ?? undefined, tracking: input.tracking },
  });
  if (r.count === 0) return { ok: false, error: "Shipment not found or not in draft state" };
  await audit(user.tenantId, user.id, "SHIPMENT_SHIP", input.shipmentId);
  return { ok: true };
}

export async function cancelShipment(shipmentId: string): Promise<Result> {
  const user = await requireStoreUser();
  const sh = await prisma.shipment.findFirst({
    where: { id: shipmentId, fromTenantId: user.tenantId ?? "__no_tenant__" },
    include: { items: true },
  });
  if (!sh) return { ok: false, error: "Shipment not found" };
  const result = await prisma.$transaction(async (tx) => {
    // 原子条件取消：只在 DRAFT 下取消（防竞态）
    const c = await tx.shipment.updateMany({ where: { id: shipmentId, status: "DRAFT" }, data: { status: "CANCELLED" } });
    if (c.count === 0) return { ok: false as const, error: "Only draft shipments can be cancelled" };
    // 仅把仍在途的项退回在库
    await tx.inventoryItem.updateMany({
      where: { id: { in: sh.items.map((i) => i.inventoryItemId) }, status: "IN_TRANSIT" },
      data: { status: "IN_STOCK" },
    });
    return { ok: true as const };
  });
  if (!result.ok) return result;
  await audit(user.tenantId, user.id, "SHIPMENT_CANCEL", sh.dnNumber);
  return { ok: true };
}

// Platform receives a SHIPPED shipment; RECEIVED lines transfer ownership to HQ.
export async function receiveShipment(input: {
  shipmentId: string;
  lines: { shipmentItemId: string; outcome: "RECEIVED" | "MISSING" | "DAMAGED"; note?: string }[];
}): Promise<Result<{ status: "RECEIVED" | "DISCREPANCY"; transferred: number }>> {
  const user = await requirePlatformUser();
  const hqStore = await getHqStore();

  return prisma.$transaction(async (tx) => {
    const sh = await tx.shipment.findUnique({ where: { id: input.shipmentId }, include: { items: true } });
    if (!sh) return { ok: false as const, error: "Shipment not found" };
    if (sh.status !== "SHIPPED") return { ok: false as const, error: "Only shipped shipments can be received" };

    const decided = new Map(input.lines.map((l) => [l.shipmentItemId, l]));
    if (sh.items.some((li) => !decided.has(li.id)))
      return { ok: false as const, error: "Every packing-list line needs a decision" };

    let received = 0;
    for (const li of sh.items) {
      const d = decided.get(li.id)!;
      await tx.shipmentItem.update({ where: { id: li.id }, data: { lineStatus: d.outcome, receiveNote: d.note ?? null } });
      const item = await tx.inventoryItem.findUnique({ where: { id: li.inventoryItemId } });
      if (!item) continue;
      if (d.outcome === "RECEIVED") {
        // 仅在仍 IN_TRANSIT 时转移；清掉任何途中残留的卖出字段
        const moved = await tx.inventoryItem.updateMany({
          where: { id: li.inventoryItemId, status: "IN_TRANSIT" },
          data: {
            originTenantId: item.originTenantId ?? item.tenantId,
            originStoreId: item.originStoreId ?? item.storeId,
            tenantId: hqStore.tenantId,
            storeId: hqStore.id,
            status: "IN_STOCK",
            soldPrice: null,
            soldToId: null,
            outAt: null,
          },
        });
        if (moved.count !== 1) throw new Error("Item changed state — reconcile");
        received++;
      } else {
        await tx.inventoryItem.updateMany({
          where: { id: li.inventoryItemId, status: "IN_TRANSIT" },
          data: { status: "IN_STOCK" },
        });
      }
    }
    const status = received === sh.items.length ? "RECEIVED" : "DISCREPANCY";
    await tx.shipment.update({
      where: { id: sh.id },
      data: { status, receivedCount: received, receivedById: user.id, receivedAt: new Date() },
    });
    await audit(null, user.id, "SHIPMENT_RECEIVE", `${sh.dnNumber} ${status} ${received}/${sh.items.length}→HQ`);
    return { ok: true as const, status, transferred: received };
  });
}
