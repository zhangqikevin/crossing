import { money, num } from "@/lib/format";
import { computeChangePct } from "@/lib/pokeprice";

// Deterministic "Sales AI Agent": aging stock, star (value × scarcity) cards, and
// real price MOVERS (30-day appreciation/decline from dual-window altValue). Zero token cost.

export type Insight = {
  kind: "AGING" | "STAR" | "MOVER";
  severity: "high" | "medium";
  direction?: "up" | "down";
  changePct?: number | null;
  itemId: string;
  cardId: string | null;
  name: string;
  grade: string;
  imageUrl: string | null;
  metric: string;
  reason: string;
  action: string;
  actionHref: string;
};

export type AgentItem = {
  id: string;
  cardId: string | null;
  certNumber: string;
  suggestedRetail: number | null;
  inAt: Date | string;
  card: {
    name: string;
    gradingCompany: string;
    gradeNumber: string;
    altValue: number | null;
    altValuePrev: number | null;
    totalPop: number;
    imageUrl: string | null;
  } | null;
};

const DAY = 86_400_000;
const AGING_HIGH = 45;
const AGING_MED = 30;
const STAR_VALUE_MIN = 500;
const STAR_POP_MAX = 1000;
const STAR_RISING_BOOST = 12; // % 30d to bump a star to high
const MOVER_UP_MED = 10;
const MOVER_UP_HIGH = 25;
const MOVER_DOWN_MED = -10;
const MOVER_DOWN_HIGH = -20;
const MOVER_VALUE_MIN = 150;

const fmtPct = (p: number) => `${p >= 0 ? "+" : ""}${p.toFixed(1)}%`;

export function computeInsights(items: AgentItem[]): Insight[] {
  const now = Date.now();
  const named = (it: AgentItem) => it.card?.name ?? "Uncached card";
  const graded = (it: AgentItem) => (it.card ? `${it.card.gradingCompany} ${it.card.gradeNumber}` : "—");

  const movers: Insight[] = [];
  const aging: Insight[] = [];
  const stars: Insight[] = [];

  for (const it of items) {
    const value = it.suggestedRetail ?? it.card?.altValue ?? 0;
    const pop = it.card?.totalPop ?? 0;
    const changePct = computeChangePct(it.card?.altValue ?? null, it.card?.altValuePrev ?? null);

    // Aging
    const days = Math.floor((now - new Date(it.inAt).getTime()) / DAY);
    if (days >= AGING_MED) {
      const high = days >= AGING_HIGH;
      aging.push({
        kind: "AGING", severity: high ? "high" : "medium", itemId: it.id, cardId: it.cardId,
        name: named(it), grade: graded(it), imageUrl: it.card?.imageUrl ?? null,
        metric: `${days} days in stock`,
        reason: high ? "Sitting well past your typical turn time." : "Aging past 30 days.",
        action: high ? "Discount ~15% or list on the Marketplace." : "Review price; consider listing.",
        actionHref: "/inventory",
      });
    }

    // Star (value × scarcity, with a rising boost)
    if (value >= STAR_VALUE_MIN && pop > 0 && pop <= STAR_POP_MAX) {
      const high = (value >= 1500 && pop <= 300) || (changePct != null && changePct >= STAR_RISING_BOOST && value >= 750);
      stars.push({
        kind: "STAR", severity: high ? "high" : "medium", changePct, itemId: it.id, cardId: it.cardId,
        name: named(it), grade: graded(it), imageUrl: it.card?.imageUrl ?? null,
        metric: `POP ${num(pop)} · ${money(value)}`,
        reason: "Scarce (low population) and high value — a standout in your case.",
        action: "Feature it / hold firm on price; strong marketplace candidate.",
        actionHref: "/inventory",
      });
    }

    // Mover (real 30-day price movement)
    if (changePct != null && value >= MOVER_VALUE_MIN && (changePct >= MOVER_UP_MED || changePct <= MOVER_DOWN_MED)) {
      const up = changePct > 0;
      const high = changePct >= MOVER_UP_HIGH || changePct <= MOVER_DOWN_HIGH;
      movers.push({
        kind: "MOVER", severity: high ? "high" : "medium", direction: up ? "up" : "down", changePct,
        itemId: it.id, cardId: it.cardId, name: named(it), grade: graded(it), imageUrl: it.card?.imageUrl ?? null,
        metric: `${fmtPct(changePct)} · ${money(value)}`,
        reason: up ? "Rising fast over the last 30 days." : "Cooling over the last 30 days.",
        action: up ? "Ride the momentum — feature it or nudge the ask up." : "Move it soon — discount or list before it slides further.",
        actionHref: "/inventory",
      });
    }
  }

  aging.sort((a, b) => parseInt(b.metric) - parseInt(a.metric));
  stars.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1));
  movers.sort((a, b) => Math.abs(b.changePct ?? 0) - Math.abs(a.changePct ?? 0));
  return [...movers.slice(0, 3), ...aging.slice(0, 3), ...stars.slice(0, 3)];
}
