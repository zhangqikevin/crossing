import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, tenantScope } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/usage";

// 库存项更新：标记卖出 / 挂牌 / 调整共享范围。强制按租户隔离校验归属。
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No session user" }, { status: 401 });

  // 隔离校验：只能操作本租户(或平台运营全部)的库存
  const item = await prisma.inventoryItem.findFirst({ where: { id, ...tenantScope(user) } });
  if (!item) return NextResponse.json({ error: "Inventory item not found or not permitted" }, { status: 404 });

  const b = await req.json().catch(() => ({}) as Record<string, unknown>);
  const action = (b as { action?: string }).action;
  const data: Record<string, unknown> = {};

  if (action === "SELL") {
    const soldPrice = Number((b as { soldPrice?: unknown }).soldPrice);
    const soldToId = (b as { soldToId?: string }).soldToId;
    if (soldToId) {
      // 隔离：买家必须属于本租户
      const c = await prisma.customer.findFirst({ where: { id: soldToId, ...tenantScope(user) } });
      if (!c) return NextResponse.json({ error: "Customer not found or not permitted" }, { status: 404 });
    }
    data.status = "SOLD";
    data.soldPrice = Number.isFinite(soldPrice) ? soldPrice : item.suggestedRetail;
    data.soldToId = soldToId ?? null;
    data.outAt = new Date();
  } else if (action === "LIST") {
    data.status = "LISTED";
  } else if (action === "UNLIST") {
    data.status = "IN_STOCK";
  } else if (typeof (b as { shareScope?: string }).shareScope === "string") {
    const scope = (b as { shareScope: string }).shareScope;
    const ALLOWED = ["STORE_ONLY", "AGGREGATE", "MARKETPLACE"];
    if (!ALLOWED.includes(scope)) return NextResponse.json({ error: "Invalid share scope" }, { status: 400 });
    data.shareScope = scope;
  } else {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  // 状态变更(卖出/挂牌/下架)只允许在可售状态，避免操作 IN_TRANSIT/SOLD 的库存
  if (action === "SELL" || action === "LIST" || action === "UNLIST") {
    // 拒绝处于活跃/已锁定 Marketplace 挂牌的库存项（避免本地卖出与挂牌脱节）
    const { count } = await prisma.inventoryItem.updateMany({
      where: {
        id,
        status: { in: ["IN_STOCK", "LISTED"] },
        NOT: { marketplaceListing: { status: { in: ["ACTIVE", "RESERVED"] } } },
      },
      data,
    });
    if (count === 0) return NextResponse.json({ error: "Item is not in a sellable state" }, { status: 409 });
  } else {
    await prisma.inventoryItem.update({ where: { id }, data });
  }
  await audit(user.tenantId, user.id, "INVENTORY_UPDATE", `${id} ${action ?? "scope"}`);
  return NextResponse.json({ ok: true });
}
