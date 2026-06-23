"use client";

import { useMemo, useState } from "react";
import { SearchInput } from "@/components/ui";
import { cn } from "@/lib/cn";

// Shared card search + faceted filter for inventory / marketplace (store + platform).
// Search matches card name or cert number. Facets are built from the card spec
// fields actually present in the rows (auto-hidden when a field has <2 values).

export type CardLike = {
  name: string;
  certNumber?: string | null;
  gradingCompany?: string | null;
  gradeNumber?: string | null;
  category?: string | null;
  brand?: string | null;
  year?: number | null;
  subject?: string | null;
  variety?: string | null;
};

export type FacetKey = "category" | "grade" | "brand" | "year" | "subject" | "variety";

const FACET_ORDER: FacetKey[] = ["category", "grade", "brand", "year", "subject", "variety"];
const FACET_LABELS: Record<FacetKey, string> = {
  category: "Category",
  grade: "Grade",
  brand: "Brand",
  year: "Year",
  subject: "Subject",
  variety: "Variety",
};

function titleCase(s: string): string {
  return s.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

// Raw value used for matching; label is what's shown in the dropdown.
function facetValue(c: CardLike, key: FacetKey): string | null {
  switch (key) {
    case "grade":
      return c.gradingCompany && c.gradeNumber ? `${c.gradingCompany} ${c.gradeNumber}` : null;
    case "category":
      return c.category ?? null;
    case "brand":
      return c.brand ?? null;
    case "year":
      return c.year != null ? String(c.year) : null;
    case "subject":
      return c.subject ?? null;
    case "variety":
      return c.variety || null;
  }
}
function facetLabel(key: FacetKey, value: string): string {
  return key === "category" ? titleCase(value) : value;
}

export type FacetDef = { key: FacetKey; label: string; options: { value: string; label: string }[] };

function buildFacets(rows: CardLike[], keys: FacetKey[]): FacetDef[] {
  const out: FacetDef[] = [];
  for (const key of keys) {
    const set = new Set<string>();
    for (const r of rows) {
      const v = facetValue(r, key);
      if (v) set.add(v);
    }
    if (set.size < 2) continue; // pointless facet
    const options = [...set]
      .sort((a, b) => (key === "year" ? Number(b) - Number(a) : a.localeCompare(b)))
      .map((value) => ({ value, label: facetLabel(key, value) }));
    out.push({ key, label: FACET_LABELS[key], options });
  }
  return out;
}

export function matchesCardSearch(c: CardLike, q: string): boolean {
  const t = q.trim().toLowerCase();
  if (!t) return true;
  return (
    c.name.toLowerCase().includes(t) || (c.certNumber ? c.certNumber.toLowerCase().includes(t) : false)
  );
}

export type Selected = Partial<Record<FacetKey, string>>;

export function applyCardFilter<T extends CardLike>(rows: T[], q: string, selected: Selected): T[] {
  const keys = Object.keys(selected).filter((k) => selected[k as FacetKey]) as FacetKey[];
  return rows.filter((r) => {
    if (!matchesCardSearch(r, q)) return false;
    for (const k of keys) if (facetValue(r, k) !== selected[k]) return false;
    return true;
  });
}

// State + derived data hook. `facetKeys` defaults to the full ordered set.
export function useCardFilter<T extends CardLike>(rows: T[], facetKeys: FacetKey[] = FACET_ORDER) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Selected>({});
  const facets = useMemo(() => buildFacets(rows, facetKeys), [rows, facetKeys]);
  const filtered = useMemo(() => applyCardFilter(rows, q, selected), [rows, q, selected]);
  const setFacet = (k: FacetKey, v: string) => setSelected((s) => ({ ...s, [k]: v || undefined }));
  const clear = () => {
    setQ("");
    setSelected({});
  };
  const active = q.trim() !== "" || Object.values(selected).some(Boolean);
  return { q, setQ, selected, setFacet, facets, filtered, clear, active };
}

// Presentational bar — drive it from useCardFilter.
export function CardSearchFilter({
  q,
  onSearch,
  facets,
  selected,
  onFacet,
  active,
  onClear,
  count,
  extra,
  searchPlaceholder = "Search card name or cert #…",
}: {
  q: string;
  onSearch: (v: string) => void;
  facets: FacetDef[];
  selected: Selected;
  onFacet: (k: FacetKey, v: string) => void;
  active: boolean;
  onClear: () => void;
  count?: React.ReactNode;
  extra?: React.ReactNode;
  searchPlaceholder?: string;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <SearchInput
        value={q}
        onChange={(e) => onSearch(e.target.value)}
        placeholder={searchPlaceholder}
        className="w-full sm:max-w-xs"
      />
      {extra}
      {facets.map((f) => (
        <select
          key={f.key}
          value={selected[f.key] ?? ""}
          onChange={(e) => onFacet(f.key, e.target.value)}
          className={cn(
            "max-w-[12rem] rounded-lg border bg-white px-2 py-1.5 text-sm focus:outline-none",
            selected[f.key]
              ? "border-brand-300 font-medium text-brand-700"
              : "border-slate-200 text-slate-600"
          )}
        >
          <option value="">{f.label}: All</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      {active && (
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          Clear
        </button>
      )}
      {count != null && <span className="ml-auto text-xs tabular-nums text-slate-400">{count}</span>}
    </div>
  );
}
