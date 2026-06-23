import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";
import { CTAButton, Section, Eyebrow, CheckItem, Tag, Glow, DotGrid } from "@/components/marketing/primitives";
import { HeroDashboard, NetworkGraphic, InventoryMock, OwnerDashboardMock, AIChatMock, CardMarquee, NetworkFeed } from "@/components/marketing/mockups";

// CTA destinations. In this build the working demo lives behind /login (demo
// accounts are listed there); a production deploy would point "Book a Demo" at a
// scheduling form and "Join / Apply" at a dealer-application form.
const DEMO = "/login";
const JOIN = "/login";
const LOGIN = "/login";

const NAV = [
  { label: "Product", href: "#buy-desk" },
  { label: "Marketplace", href: "#marketplace" },
  { label: "AI Assistant", href: "#ai" },
  { label: "For Dealers", href: "#who" },
  { label: "FAQ", href: "#faq" },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#070b16] text-slate-200 antialiased selection:bg-brand-500/30">
      {/* top ambient gradient */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[700px] bg-[radial-gradient(120%_80%_at_50%_-10%,rgba(79,70,229,0.25),transparent_60%)]" />

      <Header />

      <main>
        <Hero />
        <Showroom />
        <Problem />
        <Workflow />
        <BuyDesk />
        <Marketplace />
        <CloudInventory />
        <OwnerDashboard />
        <AIAssistant />
        <Permissions />
        <WhoFor />
        <BusinessValue />
        <FinalCTA />
        <Faq />
      </main>

      <Footer />
    </div>
  );
}

// ── Header ──────────────────────────────────────────────────────────────────
function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#070b16]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="h-8 w-8 drop-shadow" />
          <span className="text-lg font-bold tracking-tight text-white">Crossing</span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="text-sm font-medium text-slate-400 transition-colors hover:text-white">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link href={LOGIN} className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white sm:block">
            Log in
          </Link>
          <CTAButton href={DEMO}>Book a Demo</CTAButton>
        </div>
      </div>
    </header>
  );
}

// ── Hero ────────────────────────────────────────────────────────────────────
function Hero() {
  return (
    <section className="relative px-6 pb-16 pt-16 sm:pt-24">
      <Glow className="-left-40 top-10 h-[380px] w-[380px] bg-brand-600/25" />
      <Glow className="right-0 top-40 h-[320px] w-[320px] bg-cyan-500/15" />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <Eyebrow tone="cyan">Card Store Operating System</Eyebrow>
          <h1 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-[3.4rem]">
            The Operating System for{" "}
            <span className="bg-gradient-to-r from-brand-300 via-cyan-200 to-amber-200 bg-clip-text text-transparent">Modern Card Shops</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-400">
            Price every card right, turn inventory faster, and finally see your true margin in real time — backed by a dealer network
            that helps you buy and sell more.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <CTAButton href={DEMO} size="lg">
              Book a Demo
            </CTAButton>
            <CTAButton href={JOIN} variant="secondary" size="lg" arrow>
              Join the Dealer Network
            </CTAButton>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
            <span className="font-medium text-slate-400">Built for</span>
            <span>Sports cards</span>
            <span className="text-slate-700">·</span>
            <span>TCG &amp; Pokémon</span>
            <span className="text-slate-700">·</span>
            <span>Multi-store &amp; franchises</span>
          </div>
        </div>

        <div className="relative flex justify-center lg:justify-end">
          <div className="animate-floaty-slow">
            <HeroDashboard />
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Showroom (real graded-card marquee) ─────────────────────────────────────
function Showroom() {
  return (
    <section className="relative border-y border-white/5 bg-white/[0.015] py-14">
      <div className="mx-auto mb-9 max-w-6xl px-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
          Real graded inventory — priced, tracked, and ready to move
        </p>
      </div>
      <div className="space-y-3">
        <CardMarquee />
        <CardMarquee reverse />
      </div>
    </section>
  );
}

// ── Problem ─────────────────────────────────────────────────────────────────
const PROBLEMS = [
  { icon: "customers", title: "Pricing depends on a few experienced people", body: "When the owner or top buyer is off the floor, quoting quality drops — and so do margins." },
  { icon: "inventory", title: "Inventory gets trapped in showcases", body: "Slow cards sit for months, quietly locking up cash that could be working elsewhere." },
  { icon: "sales", title: "Owners cannot clearly see true margins", body: "Sales feel fine, but real gross margin, cost basis, and sell-through stay fuzzy." },
  { icon: "marketplace", title: "Multi-store inventory is disconnected", body: "Each location runs its own spreadsheet, so transfers and shared supply never happen." },
];
function Problem() {
  return (
    <Section
      eyebrow="The problem"
      eyebrowTone="gold"
      title="Card shops should not run on memory, spreadsheets, and guesswork."
      subtitle="The hobby went pro. The way most shops run the back office didn't — and the gaps quietly cost you margin and tie up your cash."
    >
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROBLEMS.map((p) => (
          <div key={p.title} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 transition-colors hover:border-white/20">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-500/10 text-amber-300 ring-1 ring-inset ring-amber-400/20">
              <Icon name={p.icon} className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-[15px] font-semibold leading-snug text-white">{p.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

// ── Workflow ────────────────────────────────────────────────────────────────
const STEPS = [
  { icon: "lookup", name: "Scan", outcome: "Identify card and certification data" },
  { icon: "layers", name: "Quote", outcome: "Use market data and POP to guide pricing" },
  { icon: "inbound", name: "Pay", outcome: "Record seller payment and cost basis" },
  { icon: "inventory", name: "Inventory", outcome: "Add the card to cloud inventory" },
  { icon: "marketplace", name: "Marketplace", outcome: "Expose eligible inventory to the network" },
  { icon: "sales", name: "Sell", outcome: "Track actual sale price" },
  { icon: "overview", name: "Analyze", outcome: "Understand margin and performance" },
];
function Workflow() {
  return (
    <Section
      id="product"
      eyebrow="How it works"
      title="Every card, from your counter to your bottom line."
      subtitle="No more juggling a price guide, a spreadsheet, and a shoebox of receipts. One place to buy, track, move, and profit."
    >
      <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {STEPS.map((s, i) => (
          <div key={s.name} className="relative rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-white ring-1 ring-inset ring-white/10">
                <Icon name={s.icon} className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold tabular-nums text-slate-600">0{i + 1}</span>
            </div>
            <div className="mt-3 text-sm font-semibold text-white">{s.name}</div>
            <div className="mt-1 text-xs leading-relaxed text-slate-400">{s.outcome}</div>
            {i < STEPS.length - 1 && (
              <span aria-hidden className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 text-slate-600 lg:block">
                →
              </span>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

// ── Smart Buy Desk ──────────────────────────────────────────────────────────
function BuyDesk() {
  return (
    <Section id="buy-desk" className="border-y border-white/5 bg-white/[0.015]">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div>
          <Eyebrow tone="indigo">Smart Buy Desk</Eyebrow>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-[2.4rem] sm:leading-[1.12]">
            Quote cards with confidence, even when the owner is not at the counter.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-400">
            Any staff member can scan a PSA certification number and instantly see what they need to make a profitable, defensible
            offer:
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            <CheckItem tone="indigo">Market reference price</CheckItem>
            <CheckItem tone="indigo">POP data</CheckItem>
            <CheckItem tone="indigo">Suggested buy price</CheckItem>
            <CheckItem tone="indigo">Suggested retail price</CheckItem>
            <CheckItem tone="indigo">Pricing tiers</CheckItem>
            <CheckItem tone="indigo">Liquidity &amp; risk signals</CheckItem>
          </ul>
          <p className="mt-7 rounded-xl border border-brand-400/20 bg-brand-500/[0.08] px-4 py-3 text-[15px] font-medium text-brand-100">
            Now every employee quotes like your most experienced buyer.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["Reduce pricing mistakes", "Onboard new staff faster", "Protect margin", "Stop underbidding good sellers", "Avoid overpaying for weak inventory"].map((b) => (
              <Tag key={b}>{b}</Tag>
            ))}
          </div>
        </div>
        <div className="flex justify-center lg:justify-end">
          <HeroDashboard />
        </div>
      </div>
    </Section>
  );
}

// ── Marketplace ─────────────────────────────────────────────────────────────
function Marketplace() {
  return (
    <Section id="marketplace" className="relative overflow-hidden">
      <Glow className="left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 bg-cyan-500/12" />
      <div className="relative">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow tone="cyan">B2B Marketplace</Eyebrow>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-[2.6rem] sm:leading-[1.1]">
            Turn isolated store inventory into a connected dealer network.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-400">
            Crossing connects participating stores into a shared dealer network. A card that's dead stock in one shop is exactly what
            another shop's customer is hunting for.
          </p>
        </div>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
          <NetworkGraphic />
          <ul className="grid gap-3.5">
            <CheckItem tone="cyan">Move slow cards before they age out</CheckItem>
            <CheckItem tone="cyan">Source cards from other shops on demand</CheckItem>
            <CheckItem tone="cyan">Improve inventory liquidity across the network</CheckItem>
            <CheckItem tone="cyan">Reduce dead inventory and write-downs</CheckItem>
            <CheckItem tone="cyan">Increase capital turnover on the same shelf space</CheckItem>
            <CheckItem tone="cyan">Make every participating store more valuable to the network</CheckItem>
            <li className="mt-2 rounded-xl border border-cyan-400/20 bg-cyan-500/[0.07] px-4 py-3 text-[15px] font-medium text-cyan-100">
              The more shops on Crossing, the faster every shop's inventory turns into cash.
            </li>
          </ul>
        </div>

        <div className="mt-12">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
            </span>
            <span className="text-sm font-semibold text-white">Moving on the network right now</span>
          </div>
          <NetworkFeed />
        </div>
      </div>
    </Section>
  );
}

// ── Cloud Inventory ─────────────────────────────────────────────────────────
function CloudInventory() {
  return (
    <Section id="inventory" className="border-y border-white/5 bg-white/[0.015]">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <InventoryMock />
        </div>
        <div className="order-1 lg:order-2">
          <Eyebrow tone="indigo">Cloud Inventory</Eyebrow>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-[2.4rem] sm:leading-[1.12]">
            Know exactly what you own, where it is, and how much cash is tied up.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-400">
            See every card you own in one place — what it cost, what it's worth, and how long it's been sitting on your shelf.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["Card name", "Year", "Set", "Grade", "Cert number", "Cost basis", "Est. retail value", "Store location", "Status", "Time in inventory"].map((a) => (
              <Tag key={a}>{a}</Tag>
            ))}
          </div>
          <p className="mt-7 rounded-xl border border-brand-400/20 bg-brand-500/[0.08] px-4 py-3 text-[15px] font-medium text-brand-100">
            Crossing helps owners see inventory as capital, not just cards in a display case.
          </p>
        </div>
      </div>
    </Section>
  );
}

// ── Owner Dashboard ─────────────────────────────────────────────────────────
function OwnerDashboard() {
  return (
    <Section id="dashboard">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div>
          <Eyebrow tone="emerald">Owner Dashboard</Eyebrow>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-[2.4rem] sm:leading-[1.12]">
            Stop guessing. See what is actually making money.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-400">
            Sales, purchases, inventory, and margin roll up into one view of real business health.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {["GMV", "Gross Profit", "Gross Margin", "Inventory Value", "Sell-through", "Aging Inventory", "Top Employees", "Store Performance"].map((k) => (
              <div key={k} className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5 text-xs font-semibold text-slate-300">
                {k}
              </div>
            ))}
          </div>
          <p className="mt-7 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.07] px-4 py-3 text-[15px] font-medium text-emerald-100">
            Understand which cards, stores, and employees are driving profit.
          </p>
        </div>
        <div className="flex justify-center lg:justify-end">
          <OwnerDashboardMock />
        </div>
      </div>
    </Section>
  );
}

// ── AI Assistant ────────────────────────────────────────────────────────────
function AIAssistant() {
  return (
    <Section id="ai" className="border-y border-white/5 bg-white/[0.015]">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div className="flex justify-center lg:justify-start">
          <AIChatMock />
        </div>
        <div>
          <Eyebrow tone="indigo">Crossing AI Assistant</Eyebrow>
          <h2 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-[2.4rem] sm:leading-[1.12]">
            A 24/7 card expert for every counter.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-400">
            Snap a photo and your team gets an instant second opinion on any card — so a good deal never has to wait on the owner.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            <CheckItem tone="indigo">Identify cards from a photo</CheckItem>
            <CheckItem tone="indigo">Set, year, variant &amp; player info</CheckItem>
            <CheckItem tone="indigo">Grading &amp; pricing questions</CheckItem>
            <CheckItem tone="indigo">Flag condition or authenticity concerns</CheckItem>
          </ul>
          <p className="mt-7 rounded-xl border border-brand-400/20 bg-brand-500/[0.08] px-4 py-3 text-[15px] font-medium text-brand-100">
            Practical, operational, and useful right at the counter.
          </p>
        </div>
      </div>
    </Section>
  );
}

// ── Permissions ─────────────────────────────────────────────────────────────
const ROLES = [
  { role: "Employees", can: "Scan, quote, intake, and run daily workflows", icon: "lookup" },
  { role: "Managers", can: "Oversee store operations and day-to-day performance", icon: "workbench" },
  { role: "Owners", can: "See margin, cost basis, and performance data", icon: "sales" },
  { role: "HQ", can: "See cross-store inventory and network-level operations", icon: "marketplace" },
];
function Permissions() {
  return (
    <Section
      eyebrow="Permissions"
      title="Give staff the tools they need while keeping owner data protected."
      subtitle="Everyone gets exactly the tools their role needs — and nothing they shouldn't see."
    >
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ROLES.map((r) => (
          <div key={r.role} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-white ring-1 ring-inset ring-white/10">
              <Icon name={r.icon} className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-white">{r.role}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{r.can}</p>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-8 max-w-2xl text-center text-[15px] font-medium text-slate-300">
        Protect your margins. Empower your staff. Keep control of the numbers that matter.
      </p>
    </Section>
  );
}

// ── Who it's for ────────────────────────────────────────────────────────────
const AUDIENCE = [
  {
    icon: "workbench",
    title: "Independent Card Shops",
    body: "For owners who want better pricing, cleaner inventory, and clearer margins.",
    tone: "indigo" as const,
  },
  {
    icon: "marketplace",
    title: "Multi-Store Operators",
    body: "For operators who need cross-location visibility, transfer opportunities, and staff performance tracking.",
    tone: "cyan" as const,
  },
  {
    icon: "customers",
    title: "Dealer Networks / Franchises",
    body: "For groups that want standardized workflows, shared supply, and network-level inventory liquidity.",
    tone: "gold" as const,
  },
];
function WhoFor() {
  return (
    <Section id="who" eyebrow="Who it's for" title="Built for every shape of card business." center>
      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {AUDIENCE.map((a) => {
          const ring =
            a.tone === "cyan" ? "bg-cyan-500/10 text-cyan-300 ring-cyan-400/20" : a.tone === "gold" ? "bg-amber-500/10 text-amber-300 ring-amber-400/20" : "bg-brand-500/10 text-brand-300 ring-brand-400/20";
          return (
            <div key={a.title} className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-6">
              <span className={cn("grid h-12 w-12 place-items-center rounded-xl ring-1 ring-inset", ring)}>
                <Icon name={a.icon} className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-xl font-bold tracking-tight text-white">{a.title}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate-400">{a.body}</p>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

// ── Business value ──────────────────────────────────────────────────────────
const VALUE = [
  { icon: "sales", title: "More gross margin", body: "Quote with market data, POP, suggested buy price, and suggested retail price." },
  { icon: "marketplace", title: "Faster inventory turnover", body: "Move slow cards through the dealer network and source inventory from other shops." },
  { icon: "bolt", title: "Less manual work", body: "Spend less time on pricing, paperwork, and data entry — and more time selling." },
  { icon: "settings", title: "Better control", body: "Run a tighter shop with clear data, role-based access, and owner-level visibility." },
];
function BusinessValue() {
  return (
    <Section eyebrow="Business value" eyebrowTone="emerald" title="Built around the numbers that actually matter." center>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {VALUE.map((v, i) => (
          <div key={v.title} className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-white ring-1 ring-inset ring-white/10">
                <Icon name={v.icon} className="h-5 w-5" />
              </span>
              <span className="text-2xl font-bold tabular-nums text-slate-700">0{i + 1}</span>
            </div>
            <h3 className="mt-4 text-lg font-bold tracking-tight text-white">{v.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{v.body}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

// ── Final CTA ───────────────────────────────────────────────────────────────
function FinalCTA() {
  return (
    <section className="relative px-6 py-24">
      <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-brand-950 via-slate-900 to-indigo-950 px-8 py-16 text-center sm:px-16">
        <DotGrid />
        <Glow className="-right-20 -top-24 h-80 w-80 bg-brand-500/30" />
        <Glow className="-bottom-24 -left-20 h-80 w-80 bg-cyan-500/20" />
        <div className="relative">
          <h2 className="mx-auto max-w-3xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-[2.6rem] sm:leading-[1.1]">
            Ready to connect your card shop to the next-generation dealer network?
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
            Book a demo and see how Crossing can help your store buy better, sell faster, and manage inventory with real margin
            visibility.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <CTAButton href={DEMO} size="lg">
              Book a Demo
            </CTAButton>
            <CTAButton href={JOIN} variant="secondary" size="lg" arrow>
              Apply to Join Crossing
            </CTAButton>
          </div>
        </div>
      </div>
    </section>
  );
}

// ── FAQ ─────────────────────────────────────────────────────────────────────
const FAQS = [
  {
    q: "Is Crossing only for PSA cards?",
    a: "PSA cert scanning is a key workflow, and Crossing is designed to support broader card inventory operations as the platform expands.",
  },
  {
    q: "Can a single store use Crossing?",
    a: "Yes. A single store can use Crossing for buy-desk pricing, cloud inventory, and margin visibility. The dealer network becomes more valuable as more stores join.",
  },
  {
    q: "Can employees see my margins?",
    a: "Crossing supports role-based permissions so sensitive owner-level data can stay protected.",
  },
  {
    q: "How does the marketplace work?",
    a: "Participating stores can make eligible inventory visible to the dealer network, helping other shops source cards and helping sellers move slow inventory.",
  },
  {
    q: "Can Crossing support multiple locations?",
    a: "Yes. Crossing is designed for single-store operators, multi-store businesses, and dealer networks.",
  },
  {
    q: "Does Crossing replace my POS?",
    a: "Crossing focuses on buy-desk workflow, inventory visibility, dealer network liquidity, and owner-level performance insights.",
  },
  {
    q: "How do we get started?",
    a: "Book a demo or apply to join the dealer network.",
  },
];
function Faq() {
  return (
    <Section id="faq" eyebrow="FAQ" title="Questions, answered." center>
      <div className="mx-auto mt-12 max-w-3xl divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
        {FAQS.map((f) => (
          <details key={f.q} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-white">
              {f.q}
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/15 text-slate-400 transition-transform duration-200 group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="pb-5 pr-10 text-[15px] leading-relaxed text-slate-400">{f.a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

// ── Footer ──────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="border-t border-white/5 px-6 py-12">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <Logo className="h-7 w-7" />
          <span className="text-base font-bold tracking-tight text-white">Crossing</span>
          <span className="ml-1 text-sm text-slate-500">The Operating System for Modern Card Shops</span>
        </div>
        <div className="flex items-center gap-6 text-sm text-slate-400">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="transition-colors hover:text-white">
              {n.label}
            </a>
          ))}
          <Link href={LOGIN} className="transition-colors hover:text-white">
            Log in
          </Link>
        </div>
      </div>
      <p className="mx-auto mt-8 w-full max-w-6xl text-xs text-slate-600">© {new Date().getFullYear()} Crossing. Dealer-grade infrastructure for card businesses.</p>
    </footer>
  );
}
