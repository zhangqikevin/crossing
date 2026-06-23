"use client";

import Link from "next/link";
import { useActionState } from "react";
import { storeLogin } from "@/lib/actions/auth";
import { PokeBall } from "@/components/PokeBall";
import { Logo } from "@/components/Logo";

const DEMO = [
  { label: "Owner / Buyer", sub: "Crossing", email: "nathan@crossing.test", password: "crossing123" },
  { label: "Clerk", sub: "Las Vegas", email: "clerk@crossing.test", password: "crossing123" },
  { label: "Sunrise Owner", sub: "external tenant", email: "owner@sunrise.test", password: "crossing123" },
];

// Elemental "energy" types — used as accent pips, recognizable Pokémon DNA.
const ENERGY = ["#F08030", "#6890F0", "#78C850", "#F8D030", "#F85888"];

function fill(email: string, password: string) {
  const f = document.getElementById("store-login") as HTMLFormElement | null;
  if (!f) return;
  const e = f.elements.namedItem("email") as HTMLInputElement | null;
  const p = f.elements.namedItem("password") as HTMLInputElement | null;
  if (e) e.value = email;
  if (p) p.value = password;
  e?.focus();
}

const INPUT =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-ink shadow-sm transition-colors placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100";

export default function StoreLoginPage() {
  const [state, action, pending] = useActionState(storeLogin, null);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Left — form */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5">
            <Logo className="h-8 w-8 drop-shadow-sm" />
            <span className="text-lg font-semibold tracking-tight text-ink">Crossing</span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">Store</span>
          </div>

          <p className="mt-9 text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-600">Store Workbench</p>
          <h1 className="mt-1.5 text-[28px] font-semibold leading-tight tracking-tight text-ink">Sign in to your store</h1>
          <p className="mt-1.5 text-sm text-slate-500">Price lookup · cloud inventory · one-tap intake.</p>

          <form id="store-login" action={action} className="mt-7 space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-600">Email</label>
              <input name="email" type="email" autoComplete="username" defaultValue="" className={INPUT} placeholder="you@store.com" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Password</label>
              <input name="password" type="password" autoComplete="current-password" defaultValue="" className={INPUT} placeholder="••••••••" />
            </div>
            {state?.error && (
              <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-100">{state.error}</div>
            )}
            <button
              type="submit"
              disabled={pending}
              className="group relative w-full overflow-hidden rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-all hover:bg-indigo-700 hover:shadow-indigo-500/40 disabled:opacity-60"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              {pending ? "Signing in…" : "Enter workbench"}
            </button>
          </form>

          <div className="mt-6">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">Demo accounts</div>
            <div className="flex flex-col gap-1.5">
              {DEMO.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => fill(a.email, a.password)}
                  className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm transition-all hover:border-indigo-300 hover:shadow-sm"
                >
                  <span>
                    <span className="font-medium text-slate-700">{a.label}</span>
                    <span className="ml-1.5 text-xs text-slate-400">{a.sub}</span>
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 group-hover:text-indigo-500">{a.email}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 border-t border-slate-100 pt-4 text-center">
            <Link href="/platform/login" className="text-sm text-slate-500 transition-colors hover:text-indigo-600">
              I'm platform ops →
            </Link>
          </div>
        </div>
      </div>

      {/* Right — Indigo League hero with a holographic graded TCG card */}
      <div className="relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 lg:flex">
        {/* glows */}
        <div className="absolute -right-20 -top-24 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="absolute -bottom-24 -left-20 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl" />
        {/* dot grid */}
        <div className="absolute inset-0 opacity-[0.10] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:26px_26px]" />
        {/* faint giant Poké Ball */}
        <PokeBall className="absolute -bottom-32 -right-28 h-[420px] w-[420px] opacity-[0.06]" />

        <div className="relative flex flex-col items-center px-10 text-center text-white">
          {/* the holographic graded card */}
          <div className="rotate-[-7deg] transition-transform duration-500 hover:rotate-0">
            <div className="w-72 rounded-[20px] bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-300 p-3 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] ring-1 ring-amber-200/60">
              {/* name + rarity */}
              <div className="flex items-center justify-between px-1">
                <span className="text-sm font-extrabold tracking-tight text-amber-950">Crossing Value</span>
                <span className="text-amber-950/70">✦</span>
              </div>
              {/* holo art window */}
              <div className="relative mt-2 h-44 overflow-hidden rounded-lg ring-2 ring-amber-300">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-cyan-400" />
                <div
                  className="animate-holo absolute inset-0 opacity-70 mix-blend-overlay"
                  style={{ backgroundImage: "linear-gradient(115deg, transparent 30%, rgba(255,255,255,.7) 45%, transparent 60%), linear-gradient(115deg, rgba(56,189,248,.55), rgba(167,139,250,.55), rgba(244,114,182,.55), rgba(250,204,21,.55), rgba(56,189,248,.55))" }}
                />
                <div className="absolute inset-0 grid place-items-center">
                  <PokeBall className="h-24 w-24 drop-shadow-[0_4px_14px_rgba(0,0,0,0.4)]" />
                </div>
                {/* grading tab */}
                <div className="absolute left-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white ring-1 ring-white/15 backdrop-blur">
                  PSA 10 · GEM MINT
                </div>
              </div>
              {/* energy + pop */}
              <div className="mt-2 flex items-center justify-between px-1">
                <div className="flex gap-1">
                  {ENERGY.map((c) => (
                    <span key={c} className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <span className="text-[10px] font-bold text-amber-950/80">POP 1,212</span>
              </div>
              {/* value slab */}
              <div className="mt-2 flex items-center justify-between rounded-lg bg-amber-950 px-2.5 py-1.5">
                <span className="text-[10px] uppercase tracking-wide text-amber-200/70">Suggested buy</span>
                <span className="flex items-baseline gap-1.5">
                  <span className="text-base font-bold text-white">$1,240</span>
                  <span className="rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">▲ +5.2%</span>
                </span>
              </div>
            </div>
          </div>

          <h2 className="mt-10 text-3xl font-semibold leading-tight tracking-tight">
            From raw to gem-mint,
            <br />
            <span className="bg-gradient-to-r from-indigo-200 via-fuchsia-200 to-amber-200 bg-clip-text text-transparent">priced like a pro.</span>
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
            Scan a cert, get a reference price, POP and a layered offer — then intake to cloud inventory in one tap.
          </p>
        </div>
      </div>
    </div>
  );
}
