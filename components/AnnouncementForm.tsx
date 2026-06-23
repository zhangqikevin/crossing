"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate, ANNOUNCE_LEVEL_LABEL } from "@/lib/format";
import { Card, Button, Field, Input, Textarea, Select, THead, TH, TBody, TR, TD, TableEmpty } from "@/components/ui";

export type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  level: string;
  active: boolean;
  createdAt: string;
};

export default function AnnouncementForm({ initial }: { initial: AnnouncementRow[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [level, setLevel] = useState("INFO");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function publish() {
    if (!title.trim() || !body.trim()) {
      setErr("Title and body are required");
      return;
    }
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, level }),
    });
    const j = await res.json();
    setBusy(false);
    if (j.ok) {
      setTitle("");
      setBody("");
      setLevel("INFO");
      router.refresh();
    } else setErr(j.error || "Failed to publish");
  }

  async function toggle(id: string, active: boolean) {
    await fetch(`/api/announcements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="text-sm font-semibold tracking-tight text-slate-700">New announcement</div>
        <div className="mt-3 space-y-3">
          <Field label="Title" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
          </Field>
          <Field label="Body" required>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Body" rows={3} />
          </Field>
          <div className="flex items-center gap-3">
            <Field label="Level" className="w-40">
              <Select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="INFO">Info</option>
                <option value="IMPORTANT">Important</option>
              </Select>
            </Field>
            <Button onClick={publish} loading={busy} surface="console" className="mt-6">
              Publish
            </Button>
          </div>
          {err && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">{err}</div>}
        </div>
      </Card>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <table className="w-full text-sm">
          <THead>
            <tr>
              <TH>Level</TH>
              <TH>Title</TH>
              <TH>Created</TH>
              <TH align="right">Active</TH>
            </tr>
          </THead>
          <TBody>
            {initial.map((a) => (
              <TR key={a.id} className="align-top">
                <TD>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      a.level === "IMPORTANT" ? "bg-amber-50 text-amber-700" : "bg-brand-50 text-brand-700"
                    }`}
                  >
                    {ANNOUNCE_LEVEL_LABEL[a.level] ?? a.level}
                  </span>
                </TD>
                <TD>
                  <div className="font-medium text-ink">{a.title}</div>
                  <div className="mt-0.5 max-w-xl whitespace-pre-line text-xs text-slate-500">{a.body}</div>
                </TD>
                <TD className="text-xs text-slate-500">{formatDate(a.createdAt)}</TD>
                <TD align="right">
                  <button
                    onClick={() => toggle(a.id, !a.active)}
                    className={`rounded-full px-2 py-0.5 text-xs font-medium transition-colors ${
                      a.active ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {a.active ? "Active" : "Inactive"}
                  </button>
                </TD>
              </TR>
            ))}
            {initial.length === 0 && <TableEmpty colSpan={4}>No announcements yet</TableEmpty>}
          </TBody>
        </table>
      </div>
    </div>
  );
}
