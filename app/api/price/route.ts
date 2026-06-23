import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { lookupCertBatch, lookupCertDetail } from "@/lib/pokeprice";
import { computeQuote, parseTiers, DEFAULT_STRATEGY, type TenantStrategy } from "@/lib/pricing";
import { upsertCard } from "@/lib/cards";
import { recordPriceLookup, audit } from "@/lib/usage";

async function loadStrategy(tenantId: string | null): Promise<TenantStrategy> {
  if (!tenantId) return DEFAULT_STRATEGY;
  const s = await prisma.tenantPriceStrategy.findUnique({ where: { tenantId } });
  if (!s) return DEFAULT_STRATEGY;
  return {
    mode: s.mode,
    buyDiscountPct: s.buyDiscountPct,
    tieredDiscounts: parseTiers(s.tieredDiscounts),
  };
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No session user" }, { status: 401 });

  const body = await req.json().catch(() => ({}) as Record<string, unknown>);
  const strategy = await loadStrategy(user.tenantId);

  // 批量查价
  if (Array.isArray((body as { certNumbers?: unknown[] }).certNumbers)) {
    const certs = ((body as { certNumbers: unknown[] }).certNumbers)
      .map((c) => String(c).trim())
      .filter(Boolean);
    if (certs.length === 0) {
      return NextResponse.json({ error: "certNumbers is empty" }, { status: 400 });
    }
    const results = await lookupCertBatch(certs);
    const withQuotes = await Promise.all(
      results.map(async (r) => {
        if (!r.ok) return r;
        const quote = computeQuote(r.data.altValue, strategy);
        // 主数据缓存写入失败不应让整批失败 —— 仍返回已算出的报价。
        const cardId = await upsertCard(r.data).catch(() => undefined);
        return { ...r, data: { ...r.data, cardId, quote } };
      })
    );
    // 计量/审计为尽力而为，不阻塞成功的查价结果。
    await recordPriceLookup(user.tenantId, certs.length).catch(() => {});
    await audit(user.tenantId, user.id, "PRICE_LOOKUP_BATCH", `n=${certs.length}`).catch(() => {});
    return NextResponse.json({ ok: true, batch: true, results: withQuotes });
  }

  // 单卡查价
  const certNumber = String((body as { certNumber?: unknown }).certNumber ?? "").trim();
  if (!certNumber) {
    return NextResponse.json({ error: "certNumber is required" }, { status: 400 });
  }
  try {
    const card = await lookupCertDetail(certNumber);
    const cardId = await upsertCard(card);
    const quote = computeQuote(card.altValue, strategy);
    await recordPriceLookup(user.tenantId, 1);
    await audit(user.tenantId, user.id, "PRICE_LOOKUP", certNumber);
    // Don't surface the upstream asset UUID in our API/UI; keep it server-side only.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { assetId: _assetId, ...rest } = card;
    // Crossing-owned (SELF) stores can route seller payment through HQ (Zelle/PayPal).
    const canHqPay = user.tenantType === "SELF";
    return NextResponse.json({ ok: true, result: { ...rest, cardId, quote, canHqPay } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, certNumber, error: msg });
  }
}
