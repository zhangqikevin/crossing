"use server";

import { prisma } from "@/lib/db";
import { requireOwner } from "@/lib/tenant";
import { audit } from "@/lib/usage";

type Result = { ok: true } | { ok: false; error: string };

export type StrategyInput = {
  mode: string;
  buyDiscountPct: number;
  tiers: { maxValue: number; factor: number }[];
};

const MODES = ["AGGRESSIVE", "NEUTRAL", "CONSERVATIVE"];

function validate(input: StrategyInput): { ok: true; tiers: { maxValue: number; factor: number }[] } | { ok: false; error: string } {
  if (!MODES.includes(input.mode)) return { ok: false, error: "Invalid strategy mode" };
  if (!Number.isFinite(input.buyDiscountPct) || input.buyDiscountPct < 0.5 || input.buyDiscountPct > 1)
    return { ok: false, error: "Base discount must be between 0.5 and 1.0" };
  if (!Array.isArray(input.tiers) || input.tiers.length > 8) return { ok: false, error: "At most 8 tiers allowed" };
  const seen = new Set<number>();
  for (const t of input.tiers) {
    // 用与持久化一致的精度（maxValue 取整、factor 两位）校验，避免四舍五入后落到 0
    if (!Number.isFinite(t.maxValue) || t.maxValue < 1) return { ok: false, error: "Tier reference price must be at least 1" };
    if (!Number.isFinite(t.factor) || t.factor < 0.01 || t.factor > 1) return { ok: false, error: "Tier factor must be between 0.01 and 1" };
    if (seen.has(Math.round(t.maxValue))) return { ok: false, error: "Tier reference prices must be distinct" };
    seen.add(Math.round(t.maxValue));
  }
  const tiers = [...input.tiers]
    .map((t) => ({ maxValue: Math.round(t.maxValue), factor: Math.round(t.factor * 100) / 100 }))
    .sort((a, b) => a.maxValue - b.maxValue);
  return { ok: true, tiers };
}

export async function updateStrategy(input: StrategyInput): Promise<Result> {
  const user = await requireOwner();
  if (!user.tenantId) return { ok: false, error: "No tenant" };

  const v = validate(input);
  if (!v.ok) return v;

  await prisma.tenantPriceStrategy.upsert({
    where: { tenantId: user.tenantId },
    update: { mode: input.mode, buyDiscountPct: input.buyDiscountPct, tieredDiscounts: JSON.stringify(v.tiers) },
    create: { tenantId: user.tenantId, mode: input.mode, buyDiscountPct: input.buyDiscountPct, tieredDiscounts: JSON.stringify(v.tiers) },
  });
  await audit(user.tenantId, user.id, "STRATEGY_UPDATE", `mode=${input.mode} base=${input.buyDiscountPct} tiers=${v.tiers.length}`);
  return { ok: true };
}
