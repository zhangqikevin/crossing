// Curated real graded cards for marketing imagery. Images are the same
// pokemontcg.io source the app already uses (plain <img>, no domain config).
// Small art = `${slug}.png`, hi-res = `${slug}_hires.png`.

export type MktCard = {
  id: string;
  subject: string; // headline name shown on the slab
  line: string; // set · number
  grade: string;
  value: string;
  delta: string; // e.g. "+5.2%" / "-0.8%"
  up: boolean;
  slug: string; // pokemontcg.io path, e.g. "base1/4"
};

const img = (slug: string) => `https://images.pokemontcg.io/${slug}.png`;
const hires = (slug: string) => `https://images.pokemontcg.io/${slug}_hires.png`;

export const cardArt = (c: MktCard) => img(c.slug);
export const cardArtHi = (c: MktCard) => hires(c.slug);

export const MKT_CARDS: MktCard[] = [
  { id: "zard", subject: "Charizard", line: "1999 Base Set · #4", grade: "PSA 10", value: "$14,200", delta: "+5.2%", up: true, slug: "base1/4" },
  { id: "lugia", subject: "Lugia", line: "2000 Neo Genesis · #9", grade: "PSA 10", value: "$9,800", delta: "+6.4%", up: true, slug: "neo1/9" },
  { id: "shiny", subject: "Shining Charizard", line: "2002 Neo Destiny · #107", grade: "PSA 9", value: "$6,500", delta: "+4.0%", up: true, slug: "neo4/107" },
  { id: "blastoise", subject: "Blastoise", line: "1999 Base Set · #2", grade: "PSA 9", value: "$1,900", delta: "+2.1%", up: true, slug: "base1/2" },
  { id: "raichu", subject: "Dark Raichu", line: "2000 Team Rocket · #83", grade: "PSA 10", value: "$1,250", delta: "+3.3%", up: true, slug: "base5/83" },
  { id: "machamp", subject: "Giovanni's Machamp", line: "2000 Gym Challenge · #6", grade: "PSA 10", value: "$720", delta: "+2.6%", up: true, slug: "gym2/6" },
  { id: "raikou", subject: "Raikou", line: "2001 Neo Revelation · #13", grade: "PSA 10", value: "$560", delta: "+1.9%", up: true, slug: "neo3/13" },
  { id: "mewtwo", subject: "Mewtwo", line: "2002 Expedition · #20", grade: "PSA 8", value: "$480", delta: "-0.8%", up: false, slug: "ecard1/20" },
  { id: "snorlax", subject: "Snorlax", line: "1999 Jungle · #11", grade: "PSA 9", value: "$430", delta: "+1.2%", up: true, slug: "base2/11" },
  { id: "feraligatr", subject: "Feraligatr", line: "2000 Neo Genesis · #4", grade: "PSA 10", value: "$390", delta: "+1.1%", up: true, slug: "neo1/4" },
  { id: "dragonite", subject: "Dragonite", line: "1999 Fossil · #4", grade: "PSA 8", value: "$270", delta: "+0.6%", up: true, slug: "base3/4" },
  { id: "lugiav", subject: "Lugia V", line: "2022 Silver Tempest · #186", grade: "PSA 9", value: "$95", delta: "+2.0%", up: true, slug: "swsh12/186" },
];

export const cardById = (id: string) => MKT_CARDS.find((c) => c.id === id) ?? MKT_CARDS[0];
