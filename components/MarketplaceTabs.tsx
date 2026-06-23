import Link from "next/link";
import { cn } from "@/lib/cn";

export function MarketplaceTabs({ active }: { active: "browse" | "listings" }) {
  const base = "rounded-lg px-4 py-1.5 text-sm font-medium transition-colors";
  const on = "bg-white text-ink shadow-sm";
  const off = "text-slate-500 hover:text-slate-700";
  return (
    <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1">
      <Link href="/marketplace" className={cn(base, active === "browse" ? on : off)}>
        Browse
      </Link>
      <Link href="/marketplace/listings" className={cn(base, active === "listings" ? on : off)}>
        My Listings
      </Link>
    </div>
  );
}
