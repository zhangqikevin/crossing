"use client";

import { useEffect, useRef, useState } from "react";
import CustomerForm from "@/components/CustomerForm";
import { Input } from "@/components/ui";

export type PickedCustomer = { id: string; name: string };

export default function CustomerPicker({
  value,
  onChange,
}: {
  value: PickedCustomer | null;
  onChange: (c: PickedCustomer | null) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PickedCustomer[]>([]);
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/customers?q=${encodeURIComponent(q)}`);
        const j = await r.json();
        setResults((j.customers ?? []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name })));
      } catch {
        setResults([]);
      }
    }, 200);
    return () => clearTimeout(t);
  }, [q, open]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  if (value) {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-1 text-sm font-medium text-brand-700">
          {value.name}
        </span>
        <button type="button" onClick={() => onChange(null)} className="text-xs text-slate-400 transition-colors hover:text-slate-600">
          clear
        </button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setOpen(true)}
        placeholder="Search customer…"
      />
      {open && (
        <div className="absolute z-30 mt-1.5 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
          {results.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onChange(c);
                setOpen(false);
              }}
              className="block w-full px-3.5 py-2 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50"
            >
              {c.name}
            </button>
          ))}
          {results.length === 0 && <div className="px-3.5 py-2 text-xs text-slate-400">No matches</div>}
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="block w-full border-t border-slate-100 px-3.5 py-2 text-left text-sm font-medium text-brand transition-colors hover:bg-brand-50"
          >
            + Add new customer
          </button>
        </div>
      )}
      {adding && (
        <CustomerForm
          onClose={() => setAdding(false)}
          onCreated={(c) => {
            onChange({ id: c.id, name: c.name });
            setAdding(false);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
