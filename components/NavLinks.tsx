"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/Icon";

export type NavItem = { href: string; label: string; icon?: string };

function NavIcon({ name, active }: { name?: string; active: boolean }) {
  if (!name) return null;
  return (
    <Icon
      name={name}
      className={cn("h-[18px] w-[18px] shrink-0 transition-opacity", active ? "opacity-100" : "opacity-60 group-hover:opacity-100")}
    />
  );
}

export default function NavLinks({
  links,
  variant,
  allHrefs,
}: {
  links: NavItem[];
  variant: "store" | "console";
  // 当导航被拆成多组分别渲染时，传入全部 href 以便跨组计算"最具体"匹配，
  // 否则子链接(/inventory/sales)所在分组之外的父链接(/inventory)会被误高亮。
  allHrefs?: string[];
}) {
  const pathname = usePathname();

  // 选出唯一"最具体"匹配项，避免父链接(如 /inventory)与子链接(/inventory/sales)同时高亮
  const pool = allHrefs ?? links.map((l) => l.href);
  const matches = pool.filter(
    (h) => pathname === h || (h !== "/" && h !== "/platform" && pathname.startsWith(h + "/"))
  );
  const activeHref = matches.sort((a, b) => b.length - a.length)[0];

  const base =
    "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors";
  const idle =
    variant === "store"
      ? "text-slate-600 hover:bg-slate-100 hover:text-ink"
      : "text-slate-400 hover:bg-white/5 hover:text-slate-200";
  const active =
    variant === "store" ? "bg-brand-50 text-brand-700" : "bg-white/10 text-white";
  const rail = variant === "store" ? "bg-brand" : "bg-console-fg";

  return (
    <>
      {links.map((l) => {
        const isActive = l.href === activeHref;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(base, isActive ? active : idle)}
          >
            {isActive && <span className={cn("absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full", rail)} />}
            <NavIcon name={l.icon} active={isActive} />
            <span>{l.label}</span>
          </Link>
        );
      })}
    </>
  );
}
