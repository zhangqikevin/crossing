import Link from "next/link";
import { logout } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/tenant";
import NavLinks, { type NavItem } from "@/components/NavLinks";
import { Logo } from "@/components/Logo";

const ROLE_LABEL: Record<string, string> = { CLERK: "Clerk", OWNER: "Owner / Buyer" };

function NavGroup({ label, links, allHrefs }: { label: string; links: NavItem[]; allHrefs: string[] }) {
  return (
    <div className="px-3">
      <div className="px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</div>
      <div className="flex flex-col gap-0.5">
        <NavLinks links={links} variant="store" allHrefs={allHrefs} />
      </div>
    </div>
  );
}

export default function StoreShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const operate: NavItem[] = [
    { href: "/workbench", label: "Workbench", icon: "workbench" },
    { href: "/agent", label: "Crossing AI Agent", icon: "sparkle" },
    { href: "/lookup", label: "Lookup", icon: "lookup" },
    { href: "/inventory", label: "Inventory", icon: "inventory" },
    { href: "/customers", label: "Customers", icon: "customers" },
    { href: "/shipments", label: "Shipments", icon: "shipments" },
    { href: "/marketplace", label: "Marketplace", icon: "marketplace" },
  ];
  const owner: NavItem[] = [
    { href: "/inventory/sales", label: "Sales", icon: "sales" },
    { href: "/settings", label: "Settings", icon: "settings" },
  ];
  const isOwner = user.role === "OWNER";
  const allHrefs = [...operate, ...(isOwner ? owner : [])].map((l) => l.href);
  const initials = user.name.replace(/[（(].*$/, "").trim().slice(0, 2);

  return (
    <div data-surface="store" className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 z-30 flex h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
        <Link href="/workbench" className="flex items-center gap-2.5 px-5 py-4">
          <Logo className="h-7 w-7" />
          <span className="text-base font-semibold tracking-tight text-ink">Crossing</span>
          <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-medium text-brand-700">Store</span>
        </Link>

        <nav className="flex-1 overflow-y-auto pb-4">
          <NavGroup label="Operate" links={operate} allHrefs={allHrefs} />
          {isOwner && <NavGroup label="Owner" links={owner} allHrefs={allHrefs} />}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold uppercase text-brand-700">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-ink">{user.name}</div>
              <div className="truncate text-xs text-slate-500">{ROLE_LABEL[user.role] ?? user.role}</div>
            </div>
          </div>
          <form action={logout} className="mt-2">
            <button className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <div className="text-sm font-medium text-ink">{user.tenantName}</div>
          {user.storeName && <span className="text-sm text-slate-400">/ {user.storeName}</span>}
          <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">Demo</span>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
