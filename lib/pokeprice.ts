// pokeprice GraphQL 客户端 —— 仅服务端调用，持有 x-api-key。
// 两步查询：证书号 → asset id → 价格(Alt) + POP。
// 健壮性：HTTP 非2xx 抛 `HTTP <status>`；body.errors 抛 errors[0].message；
//          指数退避重试最多 4 次(1s/2s/4s)；批量并发上限 3。

const ENDPOINT = process.env.POKEPRICE_URL ?? "https://proxy.kevinzhang.fun/pokeprice";
const API_KEY = process.env.POKEPRICE_API_KEY ?? "";

const RETRY_DELAYS_MS = [1000, 2000, 4000]; // 4 次尝试之间的间隔
const BATCH_CONCURRENCY = 3;

const INITIAL_CERT_QUERY = `
query InitialCert($certNumber: String!) {
  cert(certNumber: $certNumber) {
    certNumber
    gradeNumber
    gradingCompany
    asset { id }
  }
}`;

const DETAIL_QUERY = `
query Detail($id: ID!, $tsfNow: TimeSeriesFilter!, $tsfPast: TimeSeriesFilter!) {
  asset(id: $id) {
    id
    name
    images { url }
    altNow: altValueInfo(tsFilter: $tsfNow) { currentAltValue }
    altPast: altValueInfo(tsFilter: $tsfPast) { currentAltValue }
    cardPops { gradingCompany gradeNumber count }
  }
}`;

export type CardPrice = {
  certNumber: string;
  assetId: string;
  name: string;
  gradingCompany: string;
  gradeNumber: string;
  grade: string; // 如 "PSA 10"
  altValue: number | null; // Alt 参考价（当前），可能为 null
  altValuePrev: number | null; // ~30天前的 Alt 价
  changePct: number | null; // 30天涨跌幅%，两端有效时才有
  totalPop: number;
  popsByCompany: string; // 如 "PSA:12,345 / BGS:678"
  imageUrl: string | null; // 卡面图，可能为 null
};

export type BatchResult =
  | { certNumber: string; ok: true; data: CardPrice }
  | { certNumber: string; ok: false; error: string };

class CertNotFoundError extends Error {
  constructor(certNumber: string) {
    super(`Cert not found: ${certNumber}`);
    this.name = "CertNotFoundError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const APPRECIATION_LOOKBACK_DAYS = 30;
export const APPRECIATION_LOOKBACK_DAYS_PUBLIC = APPRECIATION_LOOKBACK_DAYS;

// 两个时间窗口：now(endDate=明天) 与 past(endDate=今天−30d)，startDate 均=今天−2年。
function dateWindows() {
  const now = new Date();
  const start = new Date(now);
  start.setFullYear(start.getFullYear() - 2);
  const startStr = ymd(start);
  const endNow = new Date(now);
  endNow.setDate(endNow.getDate() + 1);
  const endPast = new Date(now);
  endPast.setDate(endPast.getDate() - APPRECIATION_LOOKBACK_DAYS);
  return {
    now: { startDate: startStr, endDate: ymd(endNow) },
    past: { startDate: startStr, endDate: ymd(endPast) },
  };
}

// 涨跌幅%（仅在两端都有效且 prev>0 时返回，否则 null —— 单一诚实门）
export function computeChangePct(now: number | null, prev: number | null): number | null {
  if (now == null || prev == null || !Number.isFinite(now) || !Number.isFinite(prev) || prev <= 0) return null;
  return ((now - prev) / prev) * 100;
}

// 单次 GraphQL 请求（一次尝试）。失败抛错，由 gql() 决定是否重试。
async function gqlOnce<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const resp = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }

  const body = (await resp.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (body.errors && body.errors.length > 0) {
    throw new Error(body.errors[0].message);
  }
  return body.data as T;
}

// 带指数退避重试的 GraphQL 请求（最多 4 次，间隔 1s/2s/4s）。
async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  if (!API_KEY) throw new Error("POKEPRICE_API_KEY is not configured (server only)");
  let lastErr: unknown;
  for (let attempt = 0; attempt < RETRY_DELAYS_MS.length + 1; attempt++) {
    try {
      return await gqlOnce<T>(query, variables);
    } catch (err) {
      lastErr = err;
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined) break; // 已是最后一次尝试
      await sleep(delay);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function formatPopsByCompany(pops: Array<{ gradingCompany: string; count: number }>): string {
  const byCompany = new Map<string, number>();
  for (const p of pops) {
    byCompany.set(p.gradingCompany, (byCompany.get(p.gradingCompany) ?? 0) + (p.count ?? 0));
  }
  return Array.from(byCompany.entries())
    .map(([company, count]) => `${company}:${count.toLocaleString("en-US")}`)
    .join(" / ");
}

// 单卡查询（两步）。证书未找到抛 CertNotFoundError。
export async function lookupCert(rawCertNumber: string): Promise<CardPrice> {
  const certNumber = String(rawCertNumber).trim();

  // 第 1 步：证书号 → asset id
  const certData = await gql<{
    cert: {
      certNumber: string;
      gradeNumber: string | number;
      gradingCompany: string;
      asset: { id: string } | null;
    } | null;
  }>(INITIAL_CERT_QUERY, { certNumber });

  const cert = certData.cert;
  if (!cert || !cert.asset || !cert.asset.id) {
    throw new CertNotFoundError(certNumber);
  }

  const assetId = cert.asset.id;
  const gradingCompany = cert.gradingCompany;
  const gradeNumber = String(cert.gradeNumber);

  // 第 2 步：asset id → 当前价 + 30天前价 + POP（一次请求两个时间窗口）
  const { now, past } = dateWindows();
  const detailData = await gql<{
    asset: {
      id: string;
      name: string;
      images: Array<{ url: string }> | null;
      altNow: { currentAltValue: number | null } | null;
      altPast: { currentAltValue: number | null } | null;
      cardPops: Array<{ gradingCompany: string; gradeNumber: string | number; count: number }>;
    } | null;
  }>(DETAIL_QUERY, {
    id: assetId,
    tsfNow: { ...now, gradingCompany, gradeNumber },
    tsfPast: { ...past, gradingCompany, gradeNumber },
  });

  const asset = detailData.asset;
  if (!asset) throw new CertNotFoundError(certNumber);

  const pops = asset.cardPops ?? [];
  const totalPop = pops.reduce((sum, p) => sum + (p.count ?? 0), 0);
  const altValue = asset.altNow?.currentAltValue ?? null;
  const altValuePrev = asset.altPast?.currentAltValue ?? null;

  return {
    certNumber,
    assetId,
    name: asset.name,
    gradingCompany,
    gradeNumber,
    grade: `${gradingCompany} ${gradeNumber}`,
    altValue,
    altValuePrev,
    changePct: computeChangePct(altValue, altValuePrev),
    totalPop,
    popsByCompany: formatPopsByCompany(pops),
    imageUrl: asset.images?.[0]?.url ?? null,
  };
}

// 批量查询，并发上限 3。逐条返回成功/失败，不因单条失败中断整体。
export async function lookupCertBatch(certNumbers: string[]): Promise<BatchResult[]> {
  const results: BatchResult[] = new Array(certNumbers.length);
  let cursor = 0;

  async function worker() {
    while (cursor < certNumbers.length) {
      const index = cursor++;
      const certNumber = String(certNumbers[index]).trim();
      try {
        const data = await lookupCert(certNumber);
        results[index] = { certNumber, ok: true, data };
      } catch (err) {
        results[index] = {
          certNumber,
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }
  }

  const workers = Array.from({ length: Math.min(BATCH_CONCURRENCY, certNumbers.length) }, worker);
  await Promise.all(workers);
  return results;
}

// ───────────────────────── Rich detail lookup ─────────────────────────
// 单卡详情：在基础查价之上，把接口返回的数据尽量全部取回 —— 子评分、卡面图、
// POP（分公司分等级）、置信度/误差区间、Alt 价格时间序列、近期成交记录。
// 供 Lookup 详情页渲染（图表 / 成交表 / POP 看板 / 规格表）。

export type CardImage = { url: string; position: string | null };

export type AltPoint = { date: string; value: number }; // date: YYYY-MM-DD

export type MarketTxn = {
  id: string;
  date: string; // YYYY-MM-DD
  price: number;
  auctionHouse: string | null;
  auctionType: string | null;
  label: string | null;
  grade: string | null; // 该笔成交的评级（可能与查询等级不同）
  company: string | null;
  url: string | null;
};

export type CertSubgrades = {
  centering: string | null;
  corners: string | null;
  edges: string | null;
  surfaces: string | null;
  autograph: string | null;
  qualifier: string | null;
};

// CardDetail 是 CardPrice 的超集（含全部基础字段 + 富信息），可直接传给 upsertCard。
export type CardDetail = CardPrice & {
  year: number | null;
  subject: string | null;
  category: string | null;
  brand: string | null;
  variety: string | null;
  cardNumber: string | null;
  printRun: string | number | null;
  images: CardImage[];
  confidence: number | null; // 置信度（%）
  rangeLow: number | null; // Alt 误差区间下界
  rangeHigh: number | null; // Alt 误差区间上界
  pops: Array<{ gradingCompany: string; gradeNumber: string; count: number }>;
  series: AltPoint[]; // Alt 价格时间序列（按查询等级）
  transactions: MarketTxn[]; // 近期成交（按查询等级），按日期倒序
  listingId: string | null; // alt.xyz 活跃挂单（用于外链）
  subgrades: CertSubgrades;
};

const DETAIL_FULL_QUERY = `
query Detail($id: ID!, $certNumber: String!, $mtf: MarketTransactionFilter!, $tsf: TimeSeriesFilter!) {
  cert(certNumber: $certNumber) { centering corners edges surfaces autograph qualifier }
  asset(id: $id) {
    id name year subject category brand variety
    attributes { cardNumber printRun }
    images { position url }
    activeListings { id items { images { url position } } }
    altValueInfo(tsFilter: $tsf) {
      currentAltValue
      confidenceData { currentConfidenceMetric currentErrorLowerBound currentErrorUpperBound }
    }
    cardPops { gradingCompany gradeNumber count }
    pricingData(marketTransactionFilter: $mtf, tsFilter: $tsf) {
      altValueTimeSeries { data startDate frequency }
      marketTransactions { id date price auctionHouse auctionType label attributes { gradeNumber gradingCompany url } }
    }
  }
}`;

const MAX_TXNS = 40; // 成交表展示上限（按日期倒序取最近若干笔）
const PREV_LOOKBACK_DAYS = APPRECIATION_LOOKBACK_DAYS; // 30d，用时间序列推算涨跌幅

function isoAddDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// 单卡详情查询（两步：证书号 → asset id → 富详情）。未找到抛 CertNotFoundError。
export async function lookupCertDetail(rawCertNumber: string): Promise<CardDetail> {
  const certNumber = String(rawCertNumber).trim();

  const certData = await gql<{
    cert: { gradeNumber: string | number; gradingCompany: string; asset: { id: string } | null } | null;
  }>(INITIAL_CERT_QUERY, { certNumber });

  const cert = certData.cert;
  if (!cert || !cert.asset?.id) throw new CertNotFoundError(certNumber);

  const assetId = cert.asset.id;
  const gradingCompany = cert.gradingCompany;
  const gradeNumber = String(cert.gradeNumber);

  const now = new Date();
  const start = new Date(now);
  start.setFullYear(start.getFullYear() - 2);
  const end = new Date(now);
  end.setDate(end.getDate() + 1);
  const tsf = { startDate: ymd(start), endDate: ymd(end), gradingCompany, gradeNumber };
  const mtf = { gradingCompany, gradeNumber };

  const data = await gql<{
    cert: CertSubgrades | null;
    asset: {
      id: string;
      name: string;
      year: number | null;
      subject: string | null;
      category: string | null;
      brand: string | null;
      variety: string | null;
      attributes: { cardNumber: string | null; printRun: string | number | null } | null;
      images: CardImage[] | null;
      activeListings: Array<{ id: string; items: Array<{ images: CardImage[] | null } | null> | null }> | null;
      altValueInfo: {
        currentAltValue: number | null;
        confidenceData: {
          currentConfidenceMetric: number | null;
          currentErrorLowerBound: number | null;
          currentErrorUpperBound: number | null;
        } | null;
      } | null;
      cardPops: Array<{ gradingCompany: string; gradeNumber: string | number; count: number }> | null;
      pricingData: {
        altValueTimeSeries: { data: Array<number | null> | null; startDate: string | null; frequency: string | null } | null;
        marketTransactions: Array<{
          id: string;
          date: string;
          price: string | number | null;
          auctionHouse: string | null;
          auctionType: string | null;
          label: string | null;
          attributes: { gradeNumber: string | number | null; gradingCompany: string | null; url: string | null } | null;
        }> | null;
      } | null;
    } | null;
  }>(DETAIL_FULL_QUERY, { id: assetId, certNumber, mtf, tsf });

  const asset = data.asset;
  if (!asset) throw new CertNotFoundError(certNumber);

  // 卡面图：asset.images 优先，叠加活跃挂单图；取 FRONT，否则第一张。
  const images: CardImage[] = [];
  for (const im of asset.images ?? []) if (im?.url) images.push({ url: im.url, position: im.position ?? null });
  for (const al of asset.activeListings ?? [])
    for (const it of al?.items ?? [])
      for (const im of it?.images ?? []) if (im?.url) images.push({ url: im.url, position: im.position ?? null });
  const frontUrl = images.find((i) => i.position === "FRONT")?.url ?? images[0]?.url ?? null;

  const pops = (asset.cardPops ?? []).map((p) => ({
    gradingCompany: p.gradingCompany,
    gradeNumber: String(p.gradeNumber),
    count: p.count ?? 0,
  }));
  const totalPop = pops.reduce((s, p) => s + p.count, 0);

  // Alt 价格时间序列（按天展开）。
  const ts = asset.pricingData?.altValueTimeSeries;
  const series: AltPoint[] = [];
  if (ts?.data && ts.startDate) {
    ts.data.forEach((v, i) => {
      if (v == null || !Number.isFinite(Number(v))) return;
      series.push({ date: isoAddDays(ts.startDate as string, i), value: Math.round(Number(v) * 100) / 100 });
    });
  }

  const altValue = asset.altValueInfo?.currentAltValue ?? (series.length ? series[series.length - 1].value : null);

  // 涨跌幅：用时间序列里约 30 天前的点对比当前。
  let altValuePrev: number | null = null;
  if (series.length) {
    const lastDate = series[series.length - 1].date;
    const targetDate = isoAddDays(lastDate, -PREV_LOOKBACK_DAYS);
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i].date <= targetDate) {
        altValuePrev = series[i].value;
        break;
      }
    }
    if (altValuePrev == null) altValuePrev = series[0].value; // 序列不足 30d 时退化到最早点
  }

  // 近期成交（按日期倒序，取最近若干笔）。
  const txns: MarketTxn[] = (asset.pricingData?.marketTransactions ?? [])
    .map((t) => {
      const price = t.price == null ? NaN : Number(t.price);
      return {
        id: t.id,
        date: (t.date ?? "").slice(0, 10),
        price,
        auctionHouse: t.auctionHouse ?? null,
        auctionType: t.auctionType ?? null,
        label: t.label ?? null,
        grade: t.attributes?.gradeNumber != null ? String(t.attributes.gradeNumber) : null,
        company: t.attributes?.gradingCompany ?? null,
        url: t.attributes?.url ?? null,
      };
    })
    .filter((t) => t.date && Number.isFinite(t.price))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, MAX_TXNS);

  const conf = asset.altValueInfo?.confidenceData ?? null;

  return {
    certNumber,
    assetId,
    name: asset.name,
    gradingCompany,
    gradeNumber,
    grade: `${gradingCompany} ${gradeNumber}`,
    altValue,
    altValuePrev,
    changePct: computeChangePct(altValue, altValuePrev),
    totalPop,
    popsByCompany: formatPopsByCompany(pops),
    imageUrl: frontUrl,
    // rich
    year: asset.year ?? null,
    subject: asset.subject ?? null,
    category: asset.category ?? null,
    brand: asset.brand ?? null,
    variety: asset.variety ?? null,
    cardNumber: asset.attributes?.cardNumber ?? null,
    printRun: asset.attributes?.printRun ?? null,
    images,
    confidence: conf?.currentConfidenceMetric ?? null,
    rangeLow: conf?.currentErrorLowerBound ?? null,
    rangeHigh: conf?.currentErrorUpperBound ?? null,
    pops,
    series,
    transactions: txns,
    listingId: asset.activeListings?.[0]?.id ?? null,
    subgrades: {
      centering: data.cert?.centering ?? null,
      corners: data.cert?.corners ?? null,
      edges: data.cert?.edges ?? null,
      surfaces: data.cert?.surfaces ?? null,
      autograph: data.cert?.autograph ?? null,
      qualifier: data.cert?.qualifier ?? null,
    },
  };
}

export { CertNotFoundError };
