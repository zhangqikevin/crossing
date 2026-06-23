import Link from "next/link";
import { logout } from "@/lib/actions/auth";
import type { SessionUser } from "@/lib/tenant";
import NavLinks, { type NavItem } from "@/components/NavLinks";
import { Logo } from "@/components/Logo";

function NavGroup({ label, links, allHrefs }: { label: string; links: NavItem[]; allHrefs: string[] }) {
  return (
    <div className="px-3">
      <div className="px-3 pb-1.5 pt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className="flex flex-col gap-0.5">
        <NavLinks links={links} variant="console" allHrefs={allHrefs} />
      </div>
    </div>
  );
}

export default function ConsoleShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const operations: NavItem[] = [
    { href: "/platform", label: "Overview", icon: "overview" },
    { href: "/platform/inbound", label: "Inbound", icon: "inbound" },
    { href: "/platform/hq-inventory", label: "HQ Inventory", icon: "inventory" },
  ];
  const network: NavItem[] = [
    { href: "/platform/aggregate", label: "Aggregate", icon: "layers" },
    { href: "/platform/marketplace", label: "Marketplace", icon: "marketplace" },
    { href: "/platform/announcements", label: "Announcements", icon: "megaphone" },
  ];
  const allHrefs = [...operations, ...network].map((l) => l.href);

  return (
    <div data-surface="platform" className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 z-30 flex h-screen w-60 shrink-0 flex-col bg-console-bg text-slate-300">
        <Link href="/platform" className="flex items-center gap-2.5 px-5 py-4">
          <Logo className="h-7 w-7" />
          <span className="text-base font-semibold tracking-tight text-white">Crossing</span>
          <span className="rounded-md bg-console-fg/15 px-1.5 py-0.5 text-[11px] font-medium text-console-fg ring-1 ring-console-fg/30">
            Console
          </span>
        </Link>

        <nav className="flex-1 overflow-y-auto pb-4">
          <NavGroup label="Operations" links={operations} allHrefs={allHrefs} />
          <NavGroup label="Network" links={network} allHrefs={allHrefs} />
        </nav>

        <div className="border-t border-console-line p-3">
          <div className="px-2 py-1.5">
            <div className="text-sm font-medium text-white">{user.name}</div>
            <div className="text-xs text-console-fg">Platform Ops · All tenants</div>
          </div>
          <form action={logout} className="mt-1">
            <button className="w-full rounded-lg border border-console-line px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/90 px-6 backdrop-blur">
          <span className="text-sm font-medium text-ink">Platform Console</span>
          <span className="text-sm text-slate-400">· Cross-tenant operations</span>
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-500" />
            </span>
            Live · all tenants
          </span>
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
