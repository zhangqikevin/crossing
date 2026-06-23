import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/tenant";
import { buildOpenAIMessages, litellmConfigured, streamLiteLLM, type ChatTurn } from "@/lib/litellm";

export const dynamic = "force-dynamic";

// Stateless Pokémon/TCG assistant (workbench widget). The API key lives in env
// and never reaches the client; this route is gated to logged-in users.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!litellmConfigured()) return NextResponse.json({ error: "Chat is not configured" }, { status: 503 });

  const body = (await req.json().catch(() => ({}))) as { messages?: ChatTurn[] };
  const incoming = Array.isArray(body.messages) ? body.messages : [];
  if (incoming.length === 0) return NextResponse.json({ error: "No messages" }, { status: 400 });

  let upstream: Response;
  try {
    upstream = await streamLiteLLM(buildOpenAIMessages(incoming));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upstream error" }, { status: 502 });
  }
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return NextResponse.json({ error: `Model error (${upstream.status})`, detail: detail.slice(0, 300) }, { status: 502 });
  }

  return new Response(upstream.body, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" },
  });
}
