import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import {
  buildOpenAIMessages,
  CHAT_LIMITS,
  litellmConfigured,
  parseSSEDeltas,
  streamLiteLLM,
  type ChatTurn,
} from "@/lib/litellm";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Load a session's messages.
export async function GET(_req: NextRequest, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await params;
  const session = await prisma.chatSession.findFirst({ where: { id, userId: user.id }, select: { id: true, title: true } });
  if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const rows = await prisma.chatMessage.findMany({
    where: { sessionId: id },
    orderBy: { createdAt: "asc" },
    select: { id: true, role: true, content: true, images: true },
  });
  const messages = rows.map((m) => ({
    id: m.id,
    role: m.role,
    text: m.content,
    images: m.images ? (JSON.parse(m.images) as string[]) : [],
  }));
  return NextResponse.json({ session, messages });
}

// Delete a session (cascades messages).
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { id } = await params;
  const r = await prisma.chatSession.deleteMany({ where: { id, userId: user.id } });
  if (r.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

// Send a message: persist it, stream the model reply, and persist the reply
// (server-side tee) so the conversation survives reloads.
export async function POST(req: NextRequest, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!litellmConfigured()) return NextResponse.json({ error: "Chat is not configured" }, { status: 503 });
  const { id } = await params;

  const session = await prisma.chatSession.findFirst({ where: { id, userId: user.id }, select: { id: true, title: true } });
  if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { text?: string; images?: string[] };
  const text = String(body.text ?? "").slice(0, CHAT_LIMITS.text);
  const images = (Array.isArray(body.images) ? body.images : [])
    .filter((u) => typeof u === "string" && u.startsWith("data:image/"))
    .slice(0, CHAT_LIMITS.imagesPerMsg);
  if (!text && images.length === 0) return NextResponse.json({ error: "Empty message" }, { status: 400 });

  // Persist the user's message + auto-title the session from the first message.
  await prisma.chatMessage.create({
    data: { sessionId: id, role: "user", content: text, images: images.length ? JSON.stringify(images) : null },
  });
  if (session.title === "New chat") {
    const title = (text || "Card image").replace(/\s+/g, " ").trim().slice(0, 48) || "New chat";
    await prisma.chatSession.update({ where: { id }, data: { title } });
  }

  // Full history → model.
  const history = await prisma.chatMessage.findMany({
    where: { sessionId: id },
    orderBy: { createdAt: "asc" },
    select: { role: true, content: true, images: true },
  });
  const turns: ChatTurn[] = history.map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    text: m.content,
    images: m.images ? (JSON.parse(m.images) as string[]) : [],
  }));

  let upstream: Response;
  try {
    upstream = await streamLiteLLM(buildOpenAIMessages(turns));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upstream error" }, { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return NextResponse.json({ error: `Model error (${upstream.status})`, detail: detail.slice(0, 300) }, { status: 502 });
  }

  // Tee: forward SSE to the client while accumulating the reply, then persist it.
  const dec = new TextDecoder();
  let buf = "";
  let acc = "";
  const tee = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      controller.enqueue(chunk);
      buf += dec.decode(chunk, { stream: true });
      const { text: t, rest } = parseSSEDeltas(buf);
      acc += t;
      buf = rest;
    },
    async flush() {
      if (buf.trim()) acc += parseSSEDeltas(buf + "\n").text;
      try {
        if (acc) await prisma.chatMessage.create({ data: { sessionId: id, role: "assistant", content: acc } });
        await prisma.chatSession.update({ where: { id }, data: { updatedAt: new Date() } });
      } catch {
        /* best-effort persistence */
      }
    },
  });

  return new Response(upstream.body.pipeThrough(tee), {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" },
  });
}
