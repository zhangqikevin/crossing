"use client";

type Account = { label: string; email: string; password: string };

export default function DemoLogins({
  accounts,
  formId,
  tone = "store",
}: {
  accounts: Account[];
  formId: string;
  tone?: "store" | "platform";
}) {
  function fill(a: Account) {
    const form = document.getElementById(formId) as HTMLFormElement | null;
    if (!form) return;
    const email = form.elements.namedItem("email") as HTMLInputElement | null;
    const password = form.elements.namedItem("password") as HTMLInputElement | null;
    if (email) email.value = a.email;
    if (password) password.value = a.password;
    email?.focus();
  }

  const chip =
    tone === "platform"
      ? "border-slate-200 hover:border-console hover:bg-violet-50"
      : "border-slate-200 hover:border-brand hover:bg-brand-50";

  return (
    <div className="mt-6">
      <div className="mb-2 text-xs font-medium text-slate-400">Demo accounts (click to autofill)</div>
      <div className="flex flex-col gap-1.5">
        {accounts.map((a) => (
          <button
            key={a.email}
            type="button"
            onClick={() => fill(a)}
            className={`flex items-center justify-between rounded-lg border bg-white px-3 py-2 text-left text-sm transition-colors ${chip}`}
          >
            <span className="font-medium text-slate-700">{a.label}</span>
            <span className="font-mono text-xs text-slate-400">{a.email}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
