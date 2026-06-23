import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/usage";

// 成交入库：写收卡单(Acquisition) + 生成库存项(InventoryItem)，单事务。
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No session user" }, { status: 401 });

  const tenantId = user.tenantId;
  if (!tenantId) {
    return NextResponse.json({ error: "Platform ops have no store; intake unavailable" }, { status: 403 });
  }

  // 解析门店：店员自带 storeId；否则取该租户首个门店
  let storeId = user.storeId;
  if (!storeId) {
    const store = await prisma.store.findFirst({ where: { tenantId } });
    storeId = store?.id ?? null;
  }
  if (!storeId) return NextResponse.json({ error: "No store found" }, { status: 400 });

  const b = await req.json().catch(() => ({}) as Record<string, unknown>);
  const certNumber = String((b as { certNumber?: unknown }).certNumber ?? "").trim();
  const actualBuy = Number((b as { actualBuy?: unknown }).actualBuy);
  if (!certNumber) return NextResponse.json({ error: "certNumber is required" }, { status: 400 });
  if (!Number.isFinite(actualBuy) || actualBuy < 0) {
    return NextResponse.json({ error: "Invalid buy price" }, { status: 400 });
  }

  const numOrNull = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const data = b as Record<string, unknown>;

  // 隔离：客户必须属于本租户
  const customerId = (data.customerId as string) ?? null;
  if (customerId) {
    const cust = await prisma.customer.findFirst({ where: { id: customerId, tenantId } });
    if (!cust) return NextResponse.json({ error: "Invalid customer" }, { status: 400 });
  }

  // 付款（Mock）：仅 Crossing 自营(SELF)门店可走总部 Zelle/PayPal 远程付款；
  // 其余一律门店现金线下付款。HQ 付款必须带卖家账号。
  const isSelf = user.tenantType === "SELF";
  const reqMethod = String((data.paymentMethod as string) ?? "CASH").toUpperCase();
  const remote = isSelf && (reqMethod === "ZELLE" || reqMethod === "PAYPAL");
  const paymentMethod = remote ? reqMethod : "CASH";
  const paymentDest = remote ? String((data.paymentDest as string) ?? "").trim() : null;
  const paidBy = remote ? "HQ" : "STORE";
  if (remote && !paymentDest) {
    return NextResponse.json({ error: "Enter the seller's Zelle/PayPal to route HQ payment" }, { status: 400 });
  }

  const item = await prisma.$transaction(async (tx) => {
    const acq = await tx.acquisition.create({
      data: {
        tenantId,
        storeId: storeId!,
        userId: user.id,
        certNumber,
        cardId: (data.cardId as string) ?? null,
        refValue: numOrNull(data.refValue),
        platformBaseLow: numOrNull(data.platformBaseLow),
        platformBaseHigh: numOrNull(data.platformBaseHigh),
        suggestedBuy: numOrNull(data.suggestedBuy),
        actualBuy,
        customerRef: (data.customerRef as string) ?? null,
        customerId: (data.customerId as string) ?? null,
        paymentMethod,
        paymentDest,
        paidBy,
      },
    });
    return tx.inventoryItem.create({
      data: {
        tenantId,
        storeId: storeId!,
        certNumber,
        cardId: (data.cardId as string) ?? null,
        acquisitionId: acq.id,
        buyPrice: actualBuy,
        suggestedRetail: numOrNull(data.suggestedRetail),
        status: "IN_STOCK",
        shareScope: "AGGREGATE",
      },
    });
  });

  await audit(tenantId, user.id, "INTAKE", `${certNumber} buy=${actualBuy} pay=${paymentMethod}/${paidBy}`);
  return NextResponse.json({
    ok: true,
    id: item.id,
    payment: { method: paymentMethod, paidBy, dest: paymentDest, amount: actualBuy },
  });
}
