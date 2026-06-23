"use server";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireStoreUser, getCurrentUser, tenantScope, isPlatformOps, type SessionUser } from "@/lib/tenant";
import { audit } from "@/lib/usage";

type Result<T = {}> = ({ ok: true } & T) | { ok: false; error: string };

// 买家收货门店：店员用自己门店；老板用该租户首个非 HQ 门店。
async function resolveBuyerStore(user: SessionUser, tx: Prisma.TransactionClient): Promise<string | null> {
  if (user.storeId) return user.storeId;
  const s = await tx.store.findFirst({
    where: { tenantId: user.tenantId ?? "__no_tenant__", isHqWarehouse: false },
    orderBy: { id: "asc" },
  });
  return s?.id ?? null;
}

export async function createListing(input: { inventoryItemId: string; askPrice: number }): Promise<Result<{ listingId: string }>> {
  const user = await requireStoreUser();
  if (!user.tenantId) return { ok: false, error: "No tenant" };
  if (!Number.isFinite(input.askPrice) || input.askPrice <= 0) return { ok: false, error: "Ask price must be greater than 0" };

  try {
    const r = await prisma.$transaction(async (tx): Promise<Result<{ listingId: string }>> => {
      const item = await tx.inventoryItem.findFirst({
        where: { id: input.inventoryItemId, ...tenantScope(user), status: { in: ["IN_STOCK", "LISTED"] } },
      });
      if (!item) return { ok: false, error: "Item not found or not available" };
      const lock = await tx.inventoryItem.updateMany({
        where: { id: item.id, status: { in: ["IN_STOCK", "LISTED"] } },
        data: { status: "LISTED", shareScope: "MARKETPLACE" },
      });
      if (lock.count !== 1) return { ok: false, error: "Item is no longer available to list" };
      const listing = await tx.marketplaceListing.create({
        data: { inventoryItemId: item.id, sellerTenantId: user.tenantId!, sellerStoreId: item.storeId, askPrice: input.askPrice, status: "ACTIVE", listedById: user.id },
      });
      return { ok: true, listingId: listing.id };
    });
    if (r.ok) await audit(user.tenantId, user.id, "MARKETPLACE_LIST", `${input.inventoryItemId} $${input.askPrice}`);
    return r;
  } catch (e: unknown) {
    if (e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "P2002") return { ok: false, error: "Item already listed" };
    return { ok: false, error: e instanceof Error ? e.message : "Failed to list" };
  }
}

export async function withdrawListing(listingId: string): Promise<Result> {
  const user = await requireStoreUser();
  const listing = await prisma.marketplaceListing.findFirst({ where: { id: listingId, sellerTenantId: user.tenantId ?? "__no_tenant__" } });
  if (!listing) return { ok: false, error: "Listing not found" };
  const r = await prisma.$transaction(async (tx): Promise<Result> => {
    const w = await tx.marketplaceListing.updateMany({ where: { id: listingId, status: "ACTIVE" }, data: { status: "WITHDRAWN" } });
    if (w.count === 0) return { ok: false, error: "Only active listings can be withdrawn" };
    await tx.inventoryItem.updateMany({ where: { id: listing.inventoryItemId, status: "LISTED" }, data: { status: "IN_STOCK", shareScope: "AGGREGATE" } });
    return { ok: true };
  });
  if (r.ok) await audit(user.tenantId, user.id, "MARKETPLACE_WITHDRAW", listingId);
  return r;
}

export async function placeOrder(input: { listingId: string; note?: string }): Promise<Result<{ orderId: string }>> {
  const user = await requireStoreUser();
  if (!user.tenantId) return { ok: false, error: "No tenant" };
  const r = await prisma.$transaction(async (tx): Promise<Result<{ orderId: string }>> => {
    const listing = await tx.marketplaceListing.findUnique({ where: { id: input.listingId }, include: { inventoryItem: true } });
    if (!listing) return { ok: false, error: "Listing not found" };
    if (listing.sellerTenantId === user.tenantId) return { ok: false, error: "You cannot order your own listing" };
    const buyerStoreId = await resolveBuyerStore(user, tx);
    if (!buyerStoreId) return { ok: false, error: "No store to receive into" };
    // 并发闸：ACTIVE→RESERVED，count!==1 表示已被他人抢占
    const lock = await tx.marketplaceListing.updateMany({ where: { id: input.listingId, status: "ACTIVE" }, data: { status: "RESERVED" } });
    if (lock.count !== 1) return { ok: false, error: "This listing was just reserved by another store" };
    const il = await tx.inventoryItem.updateMany({ where: { id: listing.inventoryItemId, status: "LISTED" }, data: { status: "RESERVED" } });
    if (il.count !== 1) throw new Error("Item changed state — reconcile");
    const order = await tx.marketplaceOrder.create({
      data: { listingId: input.listingId, buyerTenantId: user.tenantId!, buyerStoreId, price: listing.askPrice, status: "PENDING", placedById: user.id, note: input.note ?? null },
    });
    return { ok: true, orderId: order.id };
  });
  if (r.ok) await audit(user.tenantId, user.id, "MARKETPLACE_ORDER", `${input.listingId} → reserve`);
  return r;
}

export async function confirmOrder(orderId: string): Promise<Result<{ transferredTo: string }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "No session user" };
  const r = await prisma.$transaction(async (tx): Promise<Result<{ transferredTo: string; detail: string }>> => {
    const order = await tx.marketplaceOrder.findUnique({
      where: { id: orderId },
      include: { listing: { include: { inventoryItem: true, sellerTenant: true } }, buyerTenant: true },
    });
    if (!order) return { ok: false, error: "Order not found" };
    const listing = order.listing;
    const canConfirm = listing.sellerTenantId === user.tenantId || isPlatformOps(user);
    if (!canConfirm) return { ok: false, error: "Not permitted" };
    if (order.status !== "PENDING" || listing.status !== "RESERVED") return { ok: false, error: "Order is no longer pending" };

    const item = listing.inventoryItem;
    // 原子转移所有权（precondition: 仍 RESERVED；count!==1 抛错回滚）
    const moved = await tx.inventoryItem.updateMany({
      where: { id: item.id, status: "RESERVED" },
      data: {
        originTenantId: item.originTenantId ?? item.tenantId,
        originStoreId: item.originStoreId ?? item.storeId,
        tenantId: order.buyerTenantId,
        storeId: order.buyerStoreId,
        status: "IN_STOCK",
        shareScope: "AGGREGATE",
        buyPrice: order.price,
        soldPrice: null,
        soldToId: null,
        outAt: null,
      },
    });
    if (moved.count !== 1) throw new Error("Item changed state — reconcile");
    await tx.marketplaceListing.update({ where: { id: listing.id }, data: { status: "SOLD" } });
    await tx.marketplaceOrder.update({ where: { id: orderId }, data: { status: "CONFIRMED", decidedById: user.id, decidedAt: new Date() } });
    return { ok: true, transferredTo: order.buyerTenantId, detail: `${listing.sellerTenant.name}→${order.buyerTenant.name} $${order.price}` };
  });
  if (r.ok) {
    await audit(user.tenantId ?? null, user.id, "MARKETPLACE_CONFIRM", `order ${orderId} ${r.detail}`);
    return { ok: true, transferredTo: r.transferredTo };
  }
  return r;
}

export async function cancelOrder(orderId: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "No session user" };
  const order = await prisma.marketplaceOrder.findUnique({ where: { id: orderId }, include: { listing: true } });
  if (!order) return { ok: false, error: "Order not found" };
  const listing = order.listing;
  const allowed = order.buyerTenantId === user.tenantId || listing.sellerTenantId === user.tenantId || isPlatformOps(user);
  if (!allowed) return { ok: false, error: "Not permitted" };
  const r = await prisma.$transaction(async (tx): Promise<Result> => {
    const c = await tx.marketplaceOrder.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELLED", decidedById: user.id, decidedAt: new Date() } });
    if (c.count === 0) return { ok: false, error: "Order is no longer pending" };
    await tx.marketplaceListing.updateMany({ where: { id: listing.id, status: "RESERVED" }, data: { status: "ACTIVE" } });
    await tx.inventoryItem.updateMany({ where: { id: listing.inventoryItemId, status: "RESERVED" }, data: { status: "LISTED" } });
    return { ok: true };
  });
  if (r.ok) await audit(user.tenantId ?? null, user.id, "MARKETPLACE_CANCEL", orderId);
  return r;
}
