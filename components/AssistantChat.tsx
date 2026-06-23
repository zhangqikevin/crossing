"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

type ChatMsg = { role: "user" | "assistant"; text: string; images?: string[] };

const EXAMPLES = [
  "Is this Charizard 1st edition or unlimited?",
  "What's a PSA 10 Base Set Blastoise worth?",
  "How do I spot a fake Pokémon card?",
];

// Downscale an uploaded image to keep the payload small (max edge 1024, JPEG).
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 1024;
      let { width, height } = img;
      if (width > max || height > max) {
        const s = max / Math.max(width, height);
        width = Math.round(width * s);
        height = Math.round(height * s);
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no canvas"));
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

export default function AssistantChat() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<string[]>([]); // data URLs queued for the next send
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function addFiles(files: FileList | null) {
    if (!files) return;
    const imgs = [...files].filter((f) => f.type.startsWith("image/")).slice(0, 4);
    for (const f of imgs) {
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
    const userMsg: ChatMsg = { role: "user", text, images: pending };
    const history = [...messages, userMsg];
    setMessages([...history, { role: "assistant", text: "" }]);
    setInput("");
    setPending([]);
    setBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map((m) => ({ role: m.role, text: m.text, images: m.images })) }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || `Error ${res.status}`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith("data:")) continue;
          const data = t.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const j = JSON.parse(data);
            const delta = j.choices?.[0]?.delta?.content;
            if (delta) {
              acc += delta;
              setMessages((prev) => {
                const next = [...prev];
                next[next.length - 1] = { role: "assistant", text: acc };
                return next;
              });
            }
          } catch {
            /* ignore keepalives / partial json */
          }
        }
      }
      if (!acc) {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", text: "(no response)" };
          return next;
        });
      }
    } catch (e) {
      setMessages((prev) => prev.slice(0, -1)); // drop the empty assistant bubble
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const empty = messages.length === 0;

  return (
    <div className="flex h-full min-h-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-900 text-white">
          <Icon name="lookup" className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight text-ink">Crossing AI Agent</div>
          <div className="text-[11px] text-slate-500">AI agent for your TCG Card business</div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            className="ml-auto rounded-lg px-2 py-1 text-xs font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            Clear
          </button>
        )}
      </div>

      {/* messages */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {empty ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-slate-600">Ask about any Pokémon or TCG card</p>
            <p className="mt-1 max-w-[16rem] text-xs text-slate-400">
              Upload a card photo to identify it, or ask about sets, grading, and value.
            </p>
            <div className="mt-4 flex flex-col gap-1.5">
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
          messages.map((m, i) => <Bubble key={i} m={m} streaming={busy && i === messages.length - 1 && m.role === "assistant"} />)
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
            className="max-h-28 min-h-[2.25rem] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-brand-300 focus:outline-none"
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
  );
}

function Bubble({ m, streaming }: { m: ChatMsg; streaming: boolean }) {
  const isUser = m.role === "user";
  return (
    <div className={isUser ? "flex justify-end" : "flex justify-start"}>
      <div
        className={
          isUser
            ? "max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-sm text-white"
            : "max-w-[85%] rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-sm text-ink"
        }
      >
        {m.images && m.images.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            {m.images.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt="card" className="h-24 w-auto rounded-lg border border-white/30" />
            ))}
          </div>
        )}
        {m.text ? (
          <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
        ) : streaming ? (
          <span className="inline-flex gap-1">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
          </span>
        ) : null}
      </div>
    </div>
  );
}
