"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { SearchInput } from "@/components/ui/Input";

type Filter = { label: string; value: string };

/**
 * Drop-in toolbar that filters the table rendered as its children — no data
 * plumbing. Rows opt in with `data-row` (and optional `data-status`). Search
 * matches row textContent; status chips match `data-status`.
 */
export function TableToolbar({
  title,
  searchPlaceholder = "Search…",
  filters,
  total,
  noun = "rows",
  actions,
  children,
}: {
  title?: string;
  searchPlaceholder?: string;
  filters?: Filter[];
  total: number;
  noun?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [visible, setVisible] = useState(total);

  const q = useMemo(() => query.trim().toLowerCase(), [query]);

  useEffect(() => {
    const root = wrapRef.current;
    if (!root) return;
    const rows = root.querySelectorAll<HTMLTableRowElement>("tbody tr[data-row]");
    let shown = 0;
    rows.forEach((row) => {
      const text = (row.textContent ?? "").toLowerCase();
      const matchesText = q === "" || text.includes(q);
      const matchesStatus = status === "" || row.dataset.status === status;
      const ok = matchesText && matchesStatus;
      row.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    setVisible(shown);
    // toggle a synthetic "no results" row if present
    const emptyRow = root.querySelector<HTMLElement>("[data-table-noresults]");
    if (emptyRow) emptyRow.style.display = shown === 0 && rows.length > 0 ? "" : "none";
  }, [q, status, children]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {title && <h2 className="text-sm font-semibold tracking-tight text-slate-700">{title}</h2>}
        <SearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full sm:max-w-xs"
        />
        {filters && filters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {filters.map((f) => {
              const on = status === f.value;
              return (
                <button
                  key={f.value || "all"}
                  type="button"
                  onClick={() => setStatus(f.value)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    on
                      ? "bg-brand text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs tabular-nums text-slate-400">
            {visible === total ? `${total} ${noun}` : `${visible} of ${total} ${noun}`}
          </span>
          {actions}
        </div>
      </div>
      <div ref={wrapRef}>{children}</div>
    </div>
  );
}
