"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { withdrawListing, confirmOrder, cancelOrder } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui";

export function MarketplaceActionButton({
  kind,
  id,
  label,
  tone = "ghost",
  confirmText,
}: {
  kind: "withdraw" | "confirm" | "cancel";
  id: string;
  label: string;
  tone?: "primary" | "ghost" | "danger" | "console";
  confirmText?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function go() {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(true);
    setErr(null);
    const fn = kind === "withdraw" ? withdrawListing : kind === "confirm" ? confirmOrder : cancelOrder;
    const res = await fn(id);
    setBusy(false);
    if (res.ok) router.refresh();
    else setErr(res.error);
  }

  const variant = tone === "primary" || tone === "console" ? "primary" : tone === "danger" ? "danger" : "secondary";
  const surface = tone === "console" ? "console" : "store";

  return (
    <span className="inline-flex items-center gap-2">
      <Button onClick={go} loading={busy} size="sm" variant={variant} surface={surface}>
        {label}
      </Button>
      {err && <span className="text-xs text-danger">{err}</span>}
    </span>
  );
}
