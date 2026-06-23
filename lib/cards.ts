import { prisma } from "@/lib/db";
import type { CardPrice } from "@/lib/pokeprice";

// 卡片主数据缓存输入：基础查价字段 + 可选规格元数据（详情查询才有）。
type UpsertCardInput = CardPrice &
  Partial<{
    year: number | null;
    subject: string | null;
    category: string | null;
    brand: string | null;
    variety: string | null;
    cardNumber: string | null;
    printRun: string | number | null;
  }>;

// 把查到的卡品写入平台共享主数据缓存（按 assetId + 评级 唯一），返回 Crossing 卡片 UUID。
// 规格字段仅在“详情查询”里存在；批量轻量查询不带这些字段时不覆盖已存规格。
export async function upsertCard(card: UpsertCardInput): Promise<string> {
  // 仅把“已提供”的规格写入，避免轻量查询用 undefined 抹掉已有规格。
  const specs: Record<string, unknown> = {};
  const put = (key: string, value: unknown) => {
    if (value !== undefined) specs[key] = value;
  };
  put("year", card.year);
  put("subject", card.subject);
  put("category", card.category);
  put("brand", card.brand);
  put("variety", card.variety);
  put("cardNumber", card.cardNumber);
  put("printRun", card.printRun != null ? String(card.printRun) : card.printRun);

  const row = await prisma.card.upsert({
    where: {
      assetId_gradingCompany_gradeNumber: {
        assetId: card.assetId,
        gradingCompany: card.gradingCompany,
        gradeNumber: card.gradeNumber,
      },
    },
    update: {
      name: card.name,
      altValue: card.altValue,
      altValuePrev: card.altValuePrev,
      totalPop: card.totalPop,
      popsByCompany: card.popsByCompany,
      imageUrl: card.imageUrl,
      refreshedAt: new Date(),
      ...specs,
    },
    create: {
      assetId: card.assetId,
      name: card.name,
      gradingCompany: card.gradingCompany,
      gradeNumber: card.gradeNumber,
      altValue: card.altValue,
      altValuePrev: card.altValuePrev,
      totalPop: card.totalPop,
      popsByCompany: card.popsByCompany,
      imageUrl: card.imageUrl,
      ...specs,
    },
  });
  return row.id;
}
