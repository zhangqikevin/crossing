"use client";

import Link from "next/link";
import { useActionState } from "react";
import { platformLogin } from "@/lib/actions/auth";
import { PokeBall } from "@/components/PokeBall";
import { Logo } from "@/components/Logo";

const ENERGY = ["#F08030", "#6890F0", "#78C850", "#F8D030", "#F85888"];

function fill(email: string, password: string) {
  const f = document.getElementById("platform-login") as HTMLFormElement | null;
  if (!f) return;
  const e = f.elements.namedItem("email") as HTMLInputElement | null;
  const p = f.elements.namedItem("password") as HTMLInputElement | null;
  if (e) e.value = email;
  if (p) p.value = password;
  e?.focus();
}

const INPUT =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-ink shadow-sm transition-colors placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100";

export default function PlatformLoginPage() {
  const [state, action, pending] = useActionState(platformLogin, null);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Left — form */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5">
            <Logo className="h-8 w-8 drop-shadow-sm" />
            <span className="text-lg font-semibold tracking-tight text-ink">Crossing</span>
            <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[11px] font-medium text-console">Console</span>
          </div>

          <div className="mt-9 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
            <span>🔒</span> PLATFORM · Internal access
          </div>
          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight text-ink">Platform operations sign-in</h1>
          <p className="mt-1.5 text-sm text-slate-500">Cross-tenant supply · inbound receiving · usage metering.</p>

          <form id="platform-login" action={action} className="mt-7 space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-600">Email</label>
              <input name="email" type="email" autoComplete="username" defaultValue="" className={INPUT} placeholder="ops@crossing.hq" />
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
              className="group relative w-full overflow-hidden rounded-xl bg-console px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition-all hover:bg-violet-700 hover:shadow-violet-500/40 disabled:opacity-60"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              {pending ? "Signing in…" : "Enter console"}
            </button>
          </form>

          <div className="mt-6">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">Demo account</div>
            <button
              type="button"
              onClick={() => fill("ops@crossing.hq", "crossingops123")}
              className="group flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm transition-all hover:border-violet-300 hover:shadow-sm"
            >
              <span className="font-medium text-slate-700">Crossing HQ Ops</span>
              <span className="font-mono text-[11px] text-slate-400 group-hover:text-console">ops@crossing.hq</span>
            </button>
          </div>

          <div className="mt-7 border-t border-slate-100 pt-4 text-center">
            <Link href="/login" className="text-sm text-slate-500 transition-colors hover:text-console">
              ← Back to store sign-in
            </Link>
          </div>
        </div>
      </div>

      {/* Right — console hero with the holographic graded card */}
      <div className="relative hidden items-center justify-center overflow-hidden bg-console-bg lg:flex">
        <div className="absolute -right-20 -top-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="absolute -bottom-24 -left-20 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(circle_at_1px_1px,#a78bfa_1px,transparent_0)] [background-size:24px_24px]" />
        <PokeBall className="absolute -bottom-32 -left-28 h-[420px] w-[420px] opacity-[0.05]" />

        <div className="relative flex flex-col items-center px-10 text-center text-white">
          <div className="rotate-[6deg] transition-transform duration-500 hover:rotate-0">
            <div className="w-72 rounded-[20px] bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-300 p-3 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] ring-1 ring-amber-200/60">
              <div className="flex items-center justify-between px-1">
                <span className="text-sm font-extrabold tracking-tight text-amber-950">Aggregate Supply</span>
                <span className="text-amber-950/70">✦</span>
              </div>
              <div className="relative mt-2 h-44 overflow-hidden rounded-lg ring-2 ring-amber-300">
                <div className="absolute inset-0 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-cyan-400" />
                <div
                  className="animate-holo absolute inset-0 opacity-70 mix-blend-overlay"
                  style={{ backgroundImage: "linear-gradient(115deg, transparent 30%, rgba(255,255,255,.7) 45%, transparent 60%), linear-gradient(115deg, rgba(34,211,238,.55), rgba(167,139,250,.55), rgba(244,114,182,.55), rgba(250,204,21,.55), rgba(34,211,238,.55))" }}
                />
                <div className="absolute inset-0 grid place-items-center">
                  <PokeBall className="h-24 w-24 drop-shadow-[0_4px_14px_rgba(0,0,0,0.4)]" />
                </div>
                <div className="absolute left-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white ring-1 ring-white/15 backdrop-blur">
                  CROSS-TENANT
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between px-1">
                <div className="flex gap-1">
                  {ENERGY.map((c) => (
                    <span key={c} className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <span className="text-[10px] font-bold text-amber-950/80">3 tenants</span>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-lg bg-amber-950 px-2.5 py-1.5">
                <span className="text-[10px] uppercase tracking-wide text-amber-200/70">Est. retail</span>
                <span className="text-base font-bold text-white">$284,910</span>
              </div>
            </div>
          </div>

          <p className="mt-10 text-xs font-medium uppercase tracking-[0.2em] text-console-fg">Platform Console</p>
          <h2 className="mt-2 text-3xl font-semibold leading-tight tracking-tight">
            Every store's inventory,
            <br />
            <span className="bg-gradient-to-r from-cyan-200 via-violet-200 to-fuchsia-200 bg-clip-text text-transparent">one supply map.</span>
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/55">
            Aggregate cross-tenant supply is the foundation for a B2B / B2C marketplace — everyone buys together, sells together.
          </p>
        </div>
      </div>
    </div>
  );
}
