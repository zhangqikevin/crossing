// One-off collector: probe the pokeprice API for real PSA certs and bake the
// ones that have a front image + a current Alt value into prisma/real-cards.json.
// Run: node scripts/collect-cards.mjs [target]
import { writeFileSync } from "node:fs";

const API_URL = process.env.POKEPRICE_URL ?? "https://proxy.kevinzhang.fun/pokeprice";
const KEY = process.env.POKEPRICE_API_KEY ?? "J_4tM1IBP304QF3y9eFqnfSpy7efTTGPg6MCncATHXc";
const TARGET = Number(process.argv[2] ?? 260);
const CONCURRENCY = 6;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

// Disjoint cert windows (different submission eras → varied card types).
const WINDOWS = [115846073, 112000000, 108000000, 102000000, 96000000, 90000000, 84000000, 78000000];
const STEP = 1;

const CERT_QUERY = `query($c:String!){cert(certNumber:$c){gradeNumber gradingCompany asset{id name year subject category brand variety attributes{cardNumber printRun} images{position url} cardPops{gradingCompany gradeNumber count}}}}`;
const ALT_QUERY = `query($id:ID!,$now:TimeSeriesFilter!,$past:TimeSeriesFilter!){asset(id:$id){n:altValueInfo(tsFilter:$now){currentAltValue} p:altValueInfo(tsFilter:$past){currentAltValue}}}`;

function ymd(d) { return d.toISOString().slice(0, 10); }
function windows(company, grade) {
  const now = new Date(); const start = new Date(now); start.setFullYear(start.getFullYear() - 2);
  const endNow = new Date(now); endNow.setDate(endNow.getDate() + 1);
  const endPast = new Date(now); endPast.setDate(endPast.getDate() - 30);
  return {
    now: { startDate: ymd(start), endDate: ymd(endNow), gradingCompany: company, gradeNumber: grade },
    past: { startDate: ymd(start), endDate: ymd(endPast), gradingCompany: company, gradeNumber: grade },
  };
}
async function gql(query, variables) {
  const res = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": KEY, "User-Agent": UA }, body: JSON.stringify({ query, variables }) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json();
  if (j.errors) throw new Error(j.errors[0].message);
  return j.data;
}
function popsByCompany(pops) {
  const m = new Map();
  for (const p of pops) m.set(p.gradingCompany, (m.get(p.gradingCompany) ?? 0) + (p.count ?? 0));
  return [...m.entries()].map(([c, n]) => `${c}:${n.toLocaleString("en-US")}`).join(" / ");
}

async function probe(cert) {
  try {
    const d = await gql(CERT_QUERY, { c: String(cert) });
    const c = d.cert; if (!c || !c.asset) return null;
    const a = c.asset;
    if (c.gradingCompany !== "PSA") return null; // 只要 PSA
    const front = (a.images ?? []).find((i) => i.position === "FRONT")?.url ?? (a.images ?? [])[0]?.url ?? null;
    if (!front) return null; // 必须有卡面图
    const grade = String(c.gradeNumber);
    const w = windows("PSA", grade);
    const av = await gql(ALT_QUERY, { id: a.id, now: w.now, past: w.past });
    const altValue = av.asset?.n?.currentAltValue ?? null;
    if (altValue == null || !(altValue > 0)) return null; // 必须有价
    const altValuePrev = av.asset?.p?.currentAltValue ?? null;
    const pops = a.cardPops ?? [];
    return {
      cert: String(cert), assetId: a.id, name: a.name, gradingCompany: "PSA", gradeNumber: grade,
      altValue: Math.round(altValue * 100) / 100,
      altValuePrev: altValuePrev != null ? Math.round(altValuePrev * 100) / 100 : null,
      totalPop: pops.reduce((s, p) => s + (p.count ?? 0), 0),
      popsByCompany: popsByCompany(pops),
      imageUrl: front,
      year: a.year ?? null, subject: a.subject ?? null, category: a.category ?? null,
      brand: a.brand ?? null, variety: a.variety || null,
      cardNumber: a.attributes?.cardNumber ?? null,
      printRun: a.attributes?.printRun != null ? String(a.attributes.printRun) : null,
    };
  } catch {
    return null;
  }
}

const collected = [];
const seenAsset = new Set();
let probed = 0;
// round-robin cursors over the windows
const cursors = WINDOWS.map((w) => w);
let wi = 0;
function nextCert() {
  const c = cursors[wi];
  cursors[wi] = c + STEP;
  wi = (wi + 1) % cursors.length;
  return c;
}

async function worker() {
  while (collected.length < TARGET && probed < TARGET * 12) {
    const cert = nextCert();
    probed++;
    const r = await probe(cert);
    if (r && !seenAsset.has(r.assetId)) {
      seenAsset.add(r.assetId);
      collected.push(r);
      if (collected.length % 20 === 0) {
        console.log(`  ${collected.length}/${TARGET} collected (probed ${probed})`);
        writeFileSync("prisma/real-cards.json", JSON.stringify(collected, null, 0)); // periodic flush
      }
    }
  }
}

console.log(`Collecting ${TARGET} real PSA cards (with image + alt value)…`);
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
collected.sort((a, b) => (a.name < b.name ? -1 : 1));
const cats = {};
for (const c of collected) cats[c.category ?? "?"] = (cats[c.category ?? "?"] ?? 0) + 1;
writeFileSync("prisma/real-cards.json", JSON.stringify(collected, null, 0));
console.log(`Done: ${collected.length} cards (probed ${probed}). Categories:`, cats);
