// Build the demo card pool from REAL Pokémon cards (api.pokemontcg.io):
// real names / images / TCGplayer market prices, across iconic sets. PSA grade,
// POP and 30d-prev are synthesized deterministically. Writes prisma/real-cards.json
// in the shape prisma/seed.ts expects. Run: node scripts/collect-pokemon.mjs [target]
import { writeFileSync } from "node:fs";

const TARGET = Number(process.argv[2] ?? 260);
const SETS = [
  "base1", "base2", "base3", "base4", "base5", "gym1", "gym2",
  "neo1", "neo2", "neo3", "neo4", "ecard1", "xy12", "sma", "cel25", "det1",
  "swsh1", "swsh4", "swsh45", "swsh12", "sv1", "sv3pt5", "sv4", "pgo",
];

// deterministic RNG (no Math.random for reproducible seeds)
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r2 = (v) => Math.round(v * 100) / 100;

// PSA grade weights + value multiplier (graded premium over raw market).
const GRADES = [
  { g: ["PSA", "10"], w: 0.40, mult: 2.4 },
  { g: ["PSA", "9"], w: 0.34, mult: 1.4 },
  { g: ["BGS", "9.5"], w: 0.06, mult: 1.9 },
  { g: ["PSA", "8"], w: 0.13, mult: 1.0 },
  { g: ["PSA", "7"], w: 0.05, mult: 0.8 },
  { g: ["BGS", "8.5"], w: 0.02, mult: 0.9 },
];
function pickGrade(rnd) {
  let x = rnd();
  for (const e of GRADES) {
    if (x < e.w) return e;
    x -= e.w;
  }
  return GRADES[0];
}

function marketPrice(c) {
  const tp = (c.tcgplayer || {}).prices || {};
  const order = ["holofoil", "reverseHolofoil", "1stEditionHolofoil", "1stEdition", "unlimitedHolofoil", "normal"];
  for (const k of order) if (tp[k] && tp[k].market) return tp[k].market;
  for (const v of Object.values(tp)) if (v && v.market) return v.market;
  const cm = (c.cardmarket || {}).prices || {};
  return cm.averageSellPrice || cm.trendPrice || null;
}

async function getSet(setId) {
  const url = `https://api.pokemontcg.io/v2/cards?q=set.id:${setId}&pageSize=250&orderBy=number&select=id,name,number,rarity,images,set,tcgplayer,cardmarket`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "crossing-demo/1.0" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const j = await res.json();
      return j.data || [];
    } catch (e) {
      if (attempt === 2) {
        console.log(`  ! ${setId} failed: ${e.message}`);
        return [];
      }
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  return [];
}

const raw = [];
for (const setId of SETS) {
  const cards = await getSet(setId);
  let kept = 0;
  for (const c of cards) {
    const img = (c.images || {}).large || (c.images || {}).small;
    const price = marketPrice(c);
    if (!img || !price || price < 1.0) continue;
    raw.push({ c, img, price });
    kept++;
  }
  console.log(`  ${setId}: ${kept} kept (of ${cards.length})`);
  await new Promise((r) => setTimeout(r, 250));
}

// dedupe by id, then spread deterministically for variety, trim to TARGET
const seen = new Set();
const uniq = raw.filter(({ c }) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
const rnd = makeRng(20260616);
uniq.sort((a, b) => makeRng(hash(a.c.id))() - makeRng(hash(b.c.id))()); // stable shuffle
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const chosen = uniq.slice(0, TARGET);

const out = chosen.map(({ c, img, price }) => {
  const ge = pickGrade(rnd);
  const year = Number((c.set.releaseDate || "").slice(0, 4)) || null;
  const setName = c.set.name;
  const num = c.number;
  const altValue = r2(Math.max(1, price * ge.mult));
  const drift = 1 + (rnd() - 0.45) * 0.45;
  const altValuePrev = r2(Math.max(1, altValue / drift));
  const pop = 30 + Math.floor(rnd() * 5200);
  return {
    cert: null, // synthetic graded cards (no real cert)
    assetId: `ptcg-${c.id}`,
    name: `${year ?? ""} Pokémon ${setName} ${c.name} #${num}`.trim(),
    gradingCompany: ge.g[0],
    gradeNumber: ge.g[1],
    altValue,
    altValuePrev,
    totalPop: pop,
    popsByCompany: `${ge.g[0]}:${pop.toLocaleString("en-US")}`,
    imageUrl: img,
    year,
    subject: c.name,
    category: "POKEMON_CARDS",
    brand: setName,
    variety: c.rarity || null,
    cardNumber: num,
    printRun: null,
  };
});

writeFileSync("prisma/real-cards.json", JSON.stringify(out, null, 0));
const byGrade = {};
for (const c of out) byGrade[`${c.gradingCompany} ${c.gradeNumber}`] = (byGrade[`${c.gradingCompany} ${c.gradeNumber}`] || 0) + 1;
console.log(`\nDone: ${out.length} Pokémon cards. Grades:`, byGrade);
console.log("sample:", out.slice(0, 4).map((c) => `${c.name} — ${c.gradingCompany} ${c.gradeNumber} — $${c.altValue}`));
