"use client";

import { Button } from "@/components/ui";

export type SaleRow = {
  date: string;
  name: string;
  grade: string;
  cert: string;
  store: string;
  buy: number;
  sold: number;
  margin: number;
  marginPct: number;
  days: number;
  clerk: string;
};

export default function SalesExport({ rows }: { rows: SaleRow[] }) {
  function exportCsv() {
    const header = ["Sold date", "Card", "Grade", "Cert", "Store", "Buy", "Sold", "Margin", "Margin %", "Days in stock", "By"];
    const lines = rows.map((r) =>
      [r.date, r.name, r.grade, r.cert, r.store, r.buy, r.sold, r.margin, (r.marginPct * 100).toFixed(1) + "%", r.days, r.clerk]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "crossing-sales.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button onClick={exportCsv} disabled={rows.length === 0} variant="secondary" size="sm">
      Export CSV
    </Button>
  );
}
