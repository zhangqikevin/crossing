// 分层定价：最终报价 = PlatformValue(平台基准) ⊕ TenantPriceStrategy(租户叠加)
//
// PlatformValue(基准/保收锚)：P1 以 pokeprice 的 Alt 参考价为输入，派生一个基准区间。
//   （后续由 Nathan 用正算+反算调校，此处为可替换的占位实现。）
// TenantPriceStrategy(叠加)：基础折扣 + 分档折扣 + 激进/保守模式。
//
// 注：此处定价为确定性计算（"古典互联网"，不烧 token）。当引入 AI 定价时，
//     token 成本在此累计并按租户计量（见 lib/usage 与 /api/price 的埋点）。

export type TenantStrategy = {
  mode: string; // AGGRESSIVE | NEUTRAL | CONSERVATIVE
  buyDiscountPct: number; // 基础折扣系数（无匹配分档时用）
  tieredDiscounts: Array<{ maxValue: number; factor: number }>;
};

export type PriceQuote = {
  priceable: boolean;
  ref: number | null; // 平台参考价(Alt)
  platformBase: { low: number; high: number } | null; // 平台基准区间(占位)
  suggestedBuy: number | null; // 建议收价(谈价上限/底价锚)
  openingOffer: number | null; // 建议起谈价
  suggestedRetail: number | null; // 建议零售价
  strategy: { mode: string; baseFactor: number; modeAdjust: number; tierApplied: boolean };
  scripts: string[]; // 话术建议(占位)
  note?: string;
};

export const DEFAULT_STRATEGY: TenantStrategy = {
  mode: "NEUTRAL",
  buyDiscountPct: 0.85,
  tieredDiscounts: [],
};

const MODE_ADJUST: Record<string, number> = {
  AGGRESSIVE: 1.03, // 愿出更高价抢卡
  NEUTRAL: 1.0,
  CONSERVATIVE: 0.97, // 更保守
};

const BASE_RANGE_SPREAD = 0.03; // 平台基准区间 ±3%（占位，待 Nathan 调校）
const OPENING_OFFER_FACTOR = 0.9; // 起谈价 = 建议收价 × 0.9，留谈价空间

export function parseTiers(json: string): Array<{ maxValue: number; factor: number }> {
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((t) => typeof t?.maxValue === "number" && typeof t?.factor === "number")
      .sort((a, b) => a.maxValue - b.maxValue);
  } catch {
    return [];
  }
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

function pickBaseFactor(ref: number, strategy: TenantStrategy): { factor: number; tierApplied: boolean } {
  const tiers = [...strategy.tieredDiscounts].sort((a, b) => a.maxValue - b.maxValue);
  for (const t of tiers) {
    if (ref <= t.maxValue) return { factor: t.factor, tierApplied: true };
  }
  return { factor: strategy.buyDiscountPct, tierApplied: false };
}

export function computeQuote(ref: number | null, strategy: TenantStrategy): PriceQuote {
  const mode = strategy.mode in MODE_ADJUST ? strategy.mode : "NEUTRAL";
  const modeAdjust = MODE_ADJUST[mode];

  if (ref == null || !Number.isFinite(ref) || ref <= 0) {
    return {
      priceable: false,
      ref: ref ?? null,
      platformBase: null,
      suggestedBuy: null,
      openingOffer: null,
      suggestedRetail: null,
      strategy: { mode, baseFactor: strategy.buyDiscountPct, modeAdjust, tierApplied: false },
      scripts: ["No Alt reference price — verify manually or check POP / recent sales before quoting."],
      note: "No platform reference price; automatic pricing unavailable.",
    };
  }

  const { factor: baseFactor, tierApplied } = pickBaseFactor(ref, strategy);
  const suggestedBuy = round(ref * baseFactor * modeAdjust);
  const openingOffer = round(suggestedBuy * OPENING_OFFER_FACTOR);
  const suggestedRetail = round(ref);
  const platformBase = {
    low: round(ref * (1 - BASE_RANGE_SPREAD)),
    high: round(ref * (1 + BASE_RANGE_SPREAD)),
  };

  const modeLabel = mode === "AGGRESSIVE" ? "Aggressive" : mode === "CONSERVATIVE" ? "Conservative" : "Neutral";
  const scripts = [
    `Open at $${openingOffer} (about ${Math.round((openingOffer / ref) * 100)}% of the $${suggestedRetail} market reference) to leave room to negotiate.`,
    `Floor is $${suggestedBuy} — close anywhere above it.`,
    `Strategy: ${modeLabel}${tierApplied ? " (tier discount applied)" : ""}.`,
  ];

  return {
    priceable: true,
    ref,
    platformBase,
    suggestedBuy,
    openingOffer,
    suggestedRetail,
    strategy: { mode, baseFactor, modeAdjust, tierApplied },
    scripts,
  };
}
