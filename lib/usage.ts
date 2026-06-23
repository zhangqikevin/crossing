import { prisma } from "@/lib/db";

// P1 定价为确定性计算，暂记 0 token；接入 AI 定价后在此按租户累计真实消耗。
// 计量的核心价值在 P1 体现在「查价次数」上（真实、按租户）。
export const PRICE_LOOKUP_TOKENS_EST = 0;

export async function recordPriceLookup(tenantId: string | null, count: number) {
  if (!tenantId) return; // 平台运营无租户，不计入某个租户的账单
  await prisma.usageRecord.create({
    data: {
      tenantId,
      kind: "PRICE_LOOKUP",
      tokens: PRICE_LOOKUP_TOKENS_EST * count,
      detail: `lookup x${count}`,
    },
  });
}

export async function audit(
  tenantId: string | null,
  userId: string | null,
  action: string,
  detail?: string
) {
  await prisma.auditLog.create({
    data: { tenantId: tenantId ?? null, userId: userId ?? null, action, detail: detail ?? null },
  });
}
