"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/cn";
import { Bubble, fileToDataUrl, readChatStream, type ChatMsg } from "@/components/chatkit";

type Session = { id: string; title: string; updatedAt: string };

const EXAMPLES = [
  "Is this Charizard 1st edition or unlimited?",
  "What's a PSA 10 Base Set Blastoise worth?",
  "How do I spot a fake Pokémon card?",
];

export default function AgentWorkspace({ initialSessions }: { initialSessions: Session[] }) {
  const [sessions, setSessions] = useState<Session[]>(initialSessions);
  const [activeId, setActiveId] = useState<string | null>(initialSessions[0]?.id ?? null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSessions[0]?.id) loadMessages(initialSessions[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, loadingMsgs]);

  async function loadMessages(id: string) {
    setLoadingMsgs(true);
    setError(null);
    try {
      const res = await fetch(`/api/agent/${id}`);
      if (!res.ok) throw new Error("load failed");
      const j = await res.json();
      setMessages((j.messages as ChatMsg[]).map((m) => ({ role: m.role, text: m.text, images: m.images })));
    } catch {
      setError("Couldn't load this chat.");
      setMessages([]);
    } finally {
      setLoadingMsgs(false);
    }
  }

  function selectSession(id: string) {
    if (id === activeId || busy) return;
    setActiveId(id);
    setInput("");
    setPending([]);
    loadMessages(id);
  }
  function newChat() {
    if (busy) return;
    setActiveId(null);
    setMessages([]);
    setInput("");
    setPending([]);
    setError(null);
  }

  async function deleteSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSessions((s) => s.filter((x) => x.id !== id));
    if (id === activeId) newChat();
    await fetch(`/api/agent/${id}`, { method: "DELETE" }).catch(() => {});
  }

  async function addFiles(files: FileList | null) {
    if (!files) return;
    for (const f of [...files].filter((x) => x.type.startsWith("image/")).slice(0, 4)) {
      try {
        const url = await fileToDataUrl(f);
        setPending((p) => (p.length >= 4 ? p : [...p, url]));
      } catch {
        setError("Couldn't read that image.");
      }
    }
  }

  async function send() {
    const text = input.trim();
    if ((!text && pending.length === 0) || busy) return;
    setError(null);
    const imgs = pending;
    setMessages((prev) => [...prev, { role: "user", text, images: imgs }, { role: "assistant", text: "" }]);
    setInput("");
    setPending([]);
    setBusy(true);

    let sid = activeId;
    try {
      if (!sid) {
        const cr = await fetch("/api/agent", { method: "POST" });
        if (!cr.ok) throw new Error("Could not start chat");
        sid = (await cr.json()).session.id as string;
        setActiveId(sid);
        setSessions((s) => [{ id: sid as string, title: "New chat", updatedAt: new Date().toISOString() }, ...s]);
      }
      const res = await fetch(`/api/agent/${sid}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, images: imgs }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Error ${res.status}`);
      }
      const final = await readChatStream(res, (acc) => {
        setMessages((prev) => {
          const n = [...prev];
          n[n.length - 1] = { role: "assistant", text: acc };
          return n;
        });
      });
      if (!final) {
        setMessages((prev) => {
          const n = [...prev];
          n[n.length - 1] = { role: "assistant", text: "(no response)" };
          return n;
        });
      }
      // reflect title + bump to top
      setSessions((s) => {
        const cur = s.find((x) => x.id === sid);
        const title = cur && cur.title === "New chat" ? (text || "Card image").slice(0, 48) : cur?.title ?? "New chat";
        return [{ id: sid as string, title, updatedAt: new Date().toISOString() }, ...s.filter((x) => x.id !== sid)];
      });
    } catch (e) {
      setMessages((prev) => prev.slice(0, -1));
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const empty = messages.length === 0 && !loadingMsgs;

  return (
    <div className="flex h-[calc(100dvh-7rem)] min-h-[520px] gap-4">
      {/* sessions */}
      <aside className="hidden w-60 shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card sm:flex">
        <div className="p-3">
          <button
            onClick={newChat}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-white shadow-brand-glow transition-colors hover:bg-brand-700"
          >
            <span className="text-base leading-none">+</span> New chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {sessions.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-slate-400">No chats yet</p>
          ) : (
            sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => selectSession(s.id)}
                className={cn(
                  "group flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                  s.id === activeId ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-50"
                )}
              >
                <Icon name="lookup" className="h-3.5 w-3.5 shrink-0 opacity-50" />
                <span className="min-w-0 flex-1 truncate">{s.title}</span>
                <span
                  onClick={(e) => deleteSession(s.id, e)}
                  className="hidden shrink-0 rounded px-1 text-slate-400 hover:text-rose-600 group-hover:inline"
                  aria-label="Delete chat"
                >
                  ×
                </span>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* chat */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-ink text-white">
            <Icon name="spark" className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight text-ink">Crossing AI Agent</div>
            <div className="text-[11px] text-slate-500">AI agent for your TCG Card business</div>
          </div>
          <button
            onClick={newChat}
            className="ml-auto rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 sm:hidden"
          >
            + New
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {loadingMsgs ? (
            <p className="py-8 text-center text-sm text-slate-400">Loading…</p>
          ) : empty ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand">
                <Icon name="spark" className="h-6 w-6" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-600">Ask about any Pokémon or TCG card</p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Upload a card photo to identify it, or ask about sets, grading, and value.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => setInput(ex)}
                    className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50/50 hover:text-brand-700"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              <Bubble key={i} m={m} streaming={busy && i === messages.length - 1 && m.role === "assistant"} />
            ))
          )}
        </div>

        {/* composer */}
        <div className="border-t border-slate-100 p-2.5">
          {error && <div className="mb-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">{error}</div>}
          {pending.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {pending.map((src, i) => (
                <div key={i} className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="upload" className="h-full w-full object-cover" />
                  <button
                    onClick={() => setPending((p) => p.filter((_, j) => j !== i))}
                    className="absolute right-0 top-0 grid h-4 w-4 place-items-center rounded-bl bg-black/60 text-[10px] text-white"
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
              aria-label="Attach image"
              title="Attach card photo"
            >
              <Icon name="inventory" className="h-4 w-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder="Ask about a card…"
              className="max-h-40 min-h-[2.25rem] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-brand-300 focus:outline-none"
            />
            <button
              type="button"
              onClick={send}
              disabled={busy || (!input.trim() && pending.length === 0)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-white shadow-brand-glow transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send"
            >
              {busy ? (
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
              ) : (
                <span className="text-sm">↑</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
