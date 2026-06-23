import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth.ts";

const prisma = new PrismaClient();

// Demo login passwords (shown on the login pages)
const STORE_PW = "crossing123";
const OPS_PW = "crossingops123";

// Tier discounts: ≤$100 → 0.9, ≤$200 → 0.8, else 0.7
const crossingTiers = JSON.stringify([
  { maxValue: 100, factor: 0.9 },
  { maxValue: 200, factor: 0.8 },
  { maxValue: 1_000_000, factor: 0.7 },
]);
const sunriseTiers = JSON.stringify([
  { maxValue: 100, factor: 0.85 },
  { maxValue: 1_000_000, factor: 0.65 },
]);

const STAR_IMAGE = "https://images.pokemontcg.io/base1/4_hires.png"; // Base Set Charizard

async function main() {
  // Clean (FK-safe order)
  await prisma.auditLog.deleteMany();
  await prisma.usageRecord.deleteMany();
  await prisma.shipmentItem.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.marketplaceOrder.deleteMany();
  await prisma.marketplaceListing.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.acquisition.deleteMany();
  await prisma.tenantPriceStrategy.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();
  await prisma.store.deleteMany();
  await prisma.card.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.tenant.deleteMany();

  // Tenant A: Crossing (SELF, first-party stores)
  const crossing = await prisma.tenant.create({
    data: {
      name: "Crossing",
      type: "SELF",
      strategy: { create: { mode: "NEUTRAL", buyDiscountPct: 0.85, tieredDiscounts: crossingTiers } },
      stores: {
        create: [
          { name: "Crossing — Las Vegas #1", location: "Las Vegas, NV" },
          { name: "Crossing — Las Vegas #2", location: "Las Vegas, NV" },
          { name: "Crossing — Austin", location: "Austin, TX" },
        ],
      },
    },
    include: { stores: true },
  });
  const lv1 = crossing.stores[0];

  const nathan = await prisma.user.create({
    data: { name: "Nathan (Buyer / Owner)", email: "nathan@crossing.test", role: "OWNER", tenantId: crossing.id, passwordHash: hashPassword(STORE_PW) },
  });
  const crossingClerk = await prisma.user.create({
    data: { name: "Clerk · Vegas", email: "clerk@crossing.test", role: "CLERK", tenantId: crossing.id, storeId: lv1.id, passwordHash: hashPassword(STORE_PW) },
  });
  void nathan;

  // Tenant B: Sunrise Cards (external tool tenant — demonstrates peer isolation)
  const sunrise = await prisma.tenant.create({
    data: {
      name: "Sunrise Cards",
      type: "TOOL",
      strategy: { create: { mode: "CONSERVATIVE", buyDiscountPct: 0.8, tieredDiscounts: sunriseTiers } },
      stores: { create: [{ name: "Sunrise Cards — Phoenix", location: "Phoenix, AZ" }] },
    },
    include: { stores: true },
  });
  await prisma.user.create({
    data: { name: "Sunrise Owner", email: "owner@sunrise.test", role: "OWNER", tenantId: sunrise.id, passwordHash: hashPassword(STORE_PW) },
  });
  const sunriseClerk = await prisma.user.create({
    data: { name: "Sunrise Clerk", email: "clerk@sunrise.test", role: "CLERK", tenantId: sunrise.id, storeId: sunrise.stores[0].id, passwordHash: hashPassword(STORE_PW) },
  });

  // Tenant C: Crossing HQ (SELF) + central warehouse store (transfer destination)
  const hq = await prisma.tenant.create({
    data: {
      name: "Crossing HQ",
      type: "SELF",
      strategy: { create: { mode: "NEUTRAL", buyDiscountPct: 0.85, tieredDiscounts: crossingTiers } },
      stores: { create: [{ name: "Crossing HQ — Central Warehouse", location: "Las Vegas, NV", isHqWarehouse: true }] },
    },
    include: { stores: true },
  });
  const hqStore = hq.stores[0];

  // Platform ops (cross-tenant, no tenant)
  const ops = await prisma.user.create({
    data: { name: "Crossing HQ Ops", email: "ops@crossing.hq", role: "PLATFORM_OPS", passwordHash: hashPassword(OPS_PW) },
  });

  // Sample customers
  await prisma.customer.createMany({
    data: [
      { tenantId: crossing.id, storeId: lv1.id, name: "Marcus Lee", contact: "marcus@example.com", type: "SELLER", notes: "Regular consignor — vintage PSA." },
      { tenantId: crossing.id, storeId: lv1.id, name: "Priya Shah", contact: "(702) 555-0148", type: "BUYER" },
      { tenantId: crossing.id, name: "Downtown Collectibles", contact: "@downtowncards", type: "BOTH", notes: "Local shop, trades both ways." },
      { tenantId: sunrise.id, storeId: sunrise.stores[0].id, name: "Avery Nguyen", contact: "avery@example.com", type: "BUYER" },
    ],
  });

  // Announcements (global, platform-authored)
  await prisma.announcement.createMany({
    data: [
      { level: "IMPORTANT", title: "Q3 buylist update is live", body: "Updated tiered buy factors are now in effect across all stores. Re-quote any held offers." },
      { level: "INFO", title: "New: card images on intake", body: "Priced cards now show a front-face thumbnail in lookup, inventory, and your workbench." },
      { level: "INFO", title: "Pack & ship to HQ", body: "You can now batch-ship purchased cards to the Crossing HQ warehouse from the Shipments tab." },
    ],
  });

  // Agent fixture: a high-value, low-pop, backdated item → triggers STAR + AGING insights
  const starCard = await prisma.card.create({
    data: {
      assetId: "seed-star-asset",
      name: "1999 Pokémon Base Set Charizard #4",
      gradingCompany: "PSA",
      gradeNumber: "10",
      altValue: 1800,
      altValuePrev: 1450, // ~+24% over 30d → Rising
      totalPop: 240,
      popsByCompany: "PSA:240",
      imageUrl: STAR_IMAGE,
      year: 1999,
      subject: "Charizard",
      category: "POKEMON_CARDS",
      brand: "Base Set",
      variety: "Rare Holo",
      cardNumber: "4",
    },
  });
  await prisma.inventoryItem.create({
    data: {
      tenantId: crossing.id,
      storeId: lv1.id,
      certNumber: "SEEDSTAR001",
      cardId: starCard.id,
      buyPrice: 1400,
      suggestedRetail: 1800,
      status: "IN_STOCK",
      inAt: new Date(Date.now() - 50 * 86_400_000),
    },
  });

  // Two ACTIVE marketplace listings owned by Sunrise — visible to Crossing's browse
  type Mkt = { assetId: string; name: string; grade: string; alt: number; prev: number | null; pop: number; buy: number; ask: number; img: string; subject: string; brand: string; year: number; cardNumber: string };
  const mk = async (o: Mkt) => {
    const card = await prisma.card.create({
      data: {
        assetId: o.assetId, name: o.name, gradingCompany: "PSA", gradeNumber: o.grade,
        altValue: o.alt, altValuePrev: o.prev, totalPop: o.pop, popsByCompany: `PSA:${o.pop}`, imageUrl: o.img,
        year: o.year, subject: o.subject, category: "POKEMON_CARDS", brand: o.brand, variety: "Rare Holo", cardNumber: o.cardNumber,
      },
    });
    const item = await prisma.inventoryItem.create({
      data: { tenantId: sunrise.id, storeId: sunrise.stores[0].id, certNumber: `SEEDMKT${o.assetId.slice(-3)}`, cardId: card.id, buyPrice: o.buy, suggestedRetail: o.alt, status: "LISTED", shareScope: "MARKETPLACE" },
    });
    await prisma.marketplaceListing.create({
      data: { inventoryItemId: item.id, sellerTenantId: sunrise.id, sellerStoreId: sunrise.stores[0].id, askPrice: o.ask, status: "ACTIVE", listedById: sunriseClerk.id },
    });
  };
  await mk({ assetId: "seed-mkt-001", name: "1999 Pokémon Base Set Blastoise #2", grade: "9", alt: 620, prev: 540, pop: 880, buy: 400, ask: 560, img: "https://images.pokemontcg.io/base1/2_hires.png", subject: "Blastoise", brand: "Base Set", year: 1999, cardNumber: "2" });
  await mk({ assetId: "seed-mkt-002", name: "2000 Pokémon Neo Genesis Lugia #9", grade: "8", alt: 2400, prev: 2600, pop: 150, buy: 1700, ask: 2200, img: "https://images.pokemontcg.io/neo1/9_hires.png", subject: "Lugia", brand: "Neo Genesis", year: 2000, cardNumber: "9" });

  // ───────────────── Bulk demo data (deterministic) ─────────────────
  function makeRng(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = makeRng(20260615);
  function pick<T>(arr: T[]): T {
    return arr[Math.floor(rnd() * arr.length)];
  }
  const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);

  // Real PSA cards collected from the pricing API (scripts/collect-cards.mjs →
  // prisma/real-cards.json). Each carries a real image, alt value, POP and the
  // full spec metadata (year/subject/category/brand/variety/cardNumber/printRun).
  type RealCard = {
    cert: string | null; assetId: string; name: string; gradingCompany: string; gradeNumber: string;
    altValue: number; altValuePrev: number | null; totalPop: number; popsByCompany: string;
    imageUrl: string; year: number | null; subject: string | null; category: string | null;
    brand: string | null; variety: string | null; cardNumber: string | null; printRun: string | null;
  };
  const realCards: RealCard[] = JSON.parse(readFileSync(new URL("./real-cards.json", import.meta.url), "utf8"));
  if (realCards.length === 0) throw new Error("real-cards.json is empty — run `node scripts/collect-cards.mjs` first");

  // Card pool (Crossing-owned UUID id; specs stored for inventory/marketplace filtering).
  const cardPool = realCards.map((c) => ({
    id: randomUUID(), // Crossing 自有唯一 UUID 主键
    assetId: c.assetId,
    name: c.name,
    gradingCompany: c.gradingCompany,
    gradeNumber: c.gradeNumber,
    altValue: c.altValue,
    altValuePrev: c.altValuePrev ?? r2(Math.max(1, c.altValue / (1 + (rnd() - 0.45) * 0.4))),
    totalPop: c.totalPop,
    popsByCompany: c.popsByCompany,
    imageUrl: c.imageUrl,
    year: c.year,
    subject: c.subject,
    category: c.category,
    brand: c.brand,
    variety: c.variety,
    cardNumber: c.cardNumber,
    printRun: c.printRun,
  }));
  await prisma.card.createMany({ data: cardPool });

  // Customers
  const firstNames = ["James", "Maria", "Wei", "Sofia", "David", "Aisha", "Kenji", "Elena", "Omar", "Grace", "Diego", "Hana", "Noah", "Leila", "Caleb", "Yuki"];
  const lastNames = ["Carter", "Nguyen", "Patel", "Rossi", "Kim", "Garcia", "Tanaka", "Brooks", "Hassan", "Lopez", "Cohen", "Silva", "Park", "Reed", "Khan", "Walsh"];
  const customers: { id: string; tenantId: string; storeId: string | null; name: string; contact: string; type: string }[] = [];
  const mkCustomers = (tenantId: string, storeId: string | null, n: number, prefix: string) => {
    for (let i = 0; i < n; i++) customers.push({ id: `${prefix}_cu_${i}`, tenantId, storeId, name: `${pick(firstNames)} ${pick(lastNames)}`, contact: `(${int(200, 799)}) 555-${int(1000, 9999)}`, type: pick(["SELLER", "BUYER", "BOTH", "SELLER"]) });
  };
  mkCustomers(crossing.id, lv1.id, 14, "cr");
  mkCustomers(sunrise.id, sunrise.stores[0].id, 10, "su");
  await prisma.customer.createMany({ data: customers });
  const custOf = (tenantId: string, type: "SELLER" | "BUYER") => {
    const pool = customers.filter((c) => c.tenantId === tenantId && (c.type === type || c.type === "BOTH"));
    return pool.length ? pick(pool).id : null;
  };

  const acqs: Record<string, unknown>[] = [];
  const invs: Record<string, unknown>[] = [];
  let seq = 0;
  const genItems = (tenantId: string, stores: { id: string }[], userId: string, count: number, status: string): string[] => {
    const ids: string[] = [];
    for (let i = 0; i < count; i++) {
      const n = seq++;
      const card = pick(cardPool);
      const store = pick(stores);
      const buy = r2(card.altValue * (0.7 + rnd() * 0.2));
      const ageDays = int(1, 120);
      const inAt = daysAgo(ageDays);
      acqs.push({ id: `ga_${n}`, tenantId, storeId: store.id, userId, certNumber: `G${n}`, cardId: card.id, refValue: card.altValue, suggestedBuy: r2(card.altValue * 0.82), actualBuy: buy, customerId: custOf(tenantId, "SELLER"), createdAt: inAt });
      const inv: Record<string, unknown> = { id: `gi_${n}`, tenantId, storeId: store.id, certNumber: `G${n}`, cardId: card.id, acquisitionId: `ga_${n}`, buyPrice: buy, suggestedRetail: card.altValue, status, shareScope: status === "LISTED" ? "MARKETPLACE" : "AGGREGATE", inAt };
      if (status === "SOLD") {
        inv.soldPrice = r2(card.altValue * (0.9 + rnd() * 0.25));
        inv.outAt = daysAgo(Math.max(0, ageDays - int(1, Math.max(1, ageDays))));
        inv.soldToId = custOf(tenantId, "BUYER");
      }
      invs.push(inv);
      ids.push(`gi_${n}`);
    }
    return ids;
  };

  genItems(crossing.id, crossing.stores, crossingClerk.id, 100, "IN_STOCK");
  genItems(crossing.id, crossing.stores, crossingClerk.id, 28, "SOLD");
  genItems(sunrise.id, sunrise.stores, sunriseClerk.id, 100, "IN_STOCK");
  genItems(sunrise.id, sunrise.stores, sunriseClerk.id, 22, "SOLD");
  const crListIds = genItems(crossing.id, crossing.stores, crossingClerk.id, 16, "LISTED");
  const suListIds = genItems(sunrise.id, sunrise.stores, sunriseClerk.id, 12, "LISTED");

  // Shipments (DN + ~20-card packing lists). RECEIVED → items at HQ; SHIPPED/DRAFT → in transit.
  const shipments: Record<string, unknown>[] = [];
  const shipItems: Record<string, unknown>[] = [];
  let dnSeq = 0;
  const genShipment = (fromTenant: { id: string; name: string }, fromStore: { id: string }, userId: string, status: string, count: number) => {
    const sid = `gs_${dnSeq}`;
    const dn = `DN-${fromTenant.name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase()}-2026060${dnSeq}-${String(dnSeq + 1).padStart(4, "0")}`;
    const itemStatus = status === "RECEIVED" ? "IN_STOCK" : "IN_TRANSIT";
    const lineStatus = status === "RECEIVED" ? "RECEIVED" : "PENDING";
    const createdAt = daysAgo(int(3, 40));
    let declared = 0;
    for (let i = 0; i < count; i++) {
      const n = seq++;
      const card = pick(cardPool);
      const buy = r2(card.altValue * (0.7 + rnd() * 0.2));
      declared += buy;
      acqs.push({ id: `ga_${n}`, tenantId: fromTenant.id, storeId: fromStore.id, userId, certNumber: `G${n}`, cardId: card.id, refValue: card.altValue, actualBuy: buy, customerId: custOf(fromTenant.id, "SELLER"), createdAt });
      const inv: Record<string, unknown> = { id: `gi_${n}`, certNumber: `G${n}`, cardId: card.id, acquisitionId: `ga_${n}`, buyPrice: buy, suggestedRetail: card.altValue, status: itemStatus, shareScope: "AGGREGATE", inAt: createdAt };
      if (status === "RECEIVED") {
        inv.tenantId = hq.id;
        inv.storeId = hqStore.id;
        inv.originTenantId = fromTenant.id;
        inv.originStoreId = fromStore.id;
      } else {
        inv.tenantId = fromTenant.id;
        inv.storeId = fromStore.id;
      }
      invs.push(inv);
      shipItems.push({ id: `gsi_${dnSeq}_${i}`, shipmentId: sid, inventoryItemId: `gi_${n}`, certNumber: `G${n}`, cardName: card.name, grade: `${card.gradingCompany} ${card.gradeNumber}`, declaredValue: buy, lineStatus });
    }
    shipments.push({ id: sid, dnNumber: dn, status, fromTenantId: fromTenant.id, fromStoreId: fromStore.id, toStoreId: hqStore.id, carrier: pick(["UPS", "FedEx", "USPS"]), tracking: status !== "DRAFT" ? `1Z${int(100000, 999999)}` : null, declaredValue: r2(declared), itemCount: count, receivedCount: status === "RECEIVED" ? count : 0, createdById: userId, receivedById: status === "RECEIVED" ? ops.id : null, createdAt, shippedAt: status !== "DRAFT" ? daysAgo(int(1, 3)) : null, receivedAt: status === "RECEIVED" ? daysAgo(int(0, 2)) : null });
    dnSeq++;
  };
  genShipment(crossing, crossing.stores[0], crossingClerk.id, "RECEIVED", 20);
  genShipment(crossing, crossing.stores[1], crossingClerk.id, "RECEIVED", 20);
  genShipment(crossing, crossing.stores[0], crossingClerk.id, "SHIPPED", 20);
  genShipment(crossing, crossing.stores[2], crossingClerk.id, "DRAFT", 20);
  genShipment(sunrise, sunrise.stores[0], sunriseClerk.id, "RECEIVED", 20);
  genShipment(sunrise, sunrise.stores[0], sunriseClerk.id, "SHIPPED", 20);

  await prisma.acquisition.createMany({ data: acqs as never });
  await prisma.inventoryItem.createMany({ data: invs as never });
  await prisma.shipment.createMany({ data: shipments as never });
  await prisma.shipmentItem.createMany({ data: shipItems as never });

  const askOf = (iid: string) => r2((invs.find((x) => x.id === iid)!.suggestedRetail as number) * 1.05);
  const listings = [
    ...crListIds.map((iid, i) => ({ id: `crl_${i}`, inventoryItemId: iid, sellerTenantId: crossing.id, sellerStoreId: lv1.id, askPrice: askOf(iid), status: "ACTIVE", listedById: crossingClerk.id })),
    ...suListIds.map((iid, i) => ({ id: `sul_${i}`, inventoryItemId: iid, sellerTenantId: sunrise.id, sellerStoreId: sunrise.stores[0].id, askPrice: askOf(iid), status: "ACTIVE", listedById: sunriseClerk.id })),
  ];
  await prisma.marketplaceListing.createMany({ data: listings });

  const counts = {
    cards: await prisma.card.count(),
    inventory: await prisma.inventoryItem.count(),
    acquisitions: await prisma.acquisition.count(),
    customers: await prisma.customer.count(),
    shipments: await prisma.shipment.count(),
    listings: await prisma.marketplaceListing.count(),
  };
  console.log("Seeded 3 tenants + bulk demo data:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
