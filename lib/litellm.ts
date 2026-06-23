// Shared LiteLLM (OpenAI-compatible) helpers for the Pokémon/TCG assistant.
// Key lives in env, server-only. Used by /api/chat (workbench) and /api/agent.

export const TCG_SYSTEM_PROMPT = `You are Crossing's TCG Agent for trading-card store staff.

SCOPE — you ONLY help with Pokémon and trading card games (TCG): cards, sets, editions, rarity, card identification, authenticity, grading (PSA/BGS/CGC), population reports, market value and pricing, collecting, and the Crossing card-store workflow (intake, inventory, marketplace).

RULES:
- If a question is not about Pokémon or TCG cards, politely decline in ONE short sentence and steer back to cards. Do not answer off-topic questions (coding, general knowledge, personal advice, etc.).
- When given a card image, identify the card, set, card number, rarity, and anything notable (edition, holo, condition cues).
- Be concise, accurate, and practical. Use plain text (short paragraphs / small lists). If unsure of an exact price, give a sensible range and say it's an estimate.`;

export type ChatTurn = { role: "user" | "assistant"; text?: string; images?: string[] };

export const CHAT_LIMITS = { messages: 16, imagesPerMsg: 4, text: 6000 };

// Build OpenAI-style messages (vision parts for user images via data URLs).
export function buildOpenAIMessages(history: ChatTurn[]): Array<Record<string, unknown>> {
  const messages: Array<Record<string, unknown>> = [{ role: "system", content: TCG_SYSTEM_PROMPT }];
  for (const m of history.slice(-CHAT_LIMITS.messages)) {
    const role = m.role === "assistant" ? "assistant" : "user";
    const text = String(m.text ?? "").slice(0, CHAT_LIMITS.text);
    const images = (Array.isArray(m.images) ? m.images : [])
      .filter((u) => typeof u === "string" && u.startsWith("data:image/"))
      .slice(0, CHAT_LIMITS.imagesPerMsg);
    if (role === "user" && images.length > 0) {
      messages.push({
        role,
        content: [
          ...(text ? [{ type: "text", text }] : []),
          ...images.map((u) => ({ type: "image_url", image_url: { url: u } })),
        ],
      });
    } else {
      messages.push({ role, content: text });
    }
  }
  return messages;
}

export function litellmConfigured(): boolean {
  return Boolean(process.env.LITELLM_URL && process.env.LITELLM_API_KEY);
}

// Call LiteLLM with streaming; returns the raw upstream Response (SSE body).
export async function streamLiteLLM(messages: Array<Record<string, unknown>>): Promise<Response> {
  const url = (process.env.LITELLM_URL || "").replace(/\/$/, "");
  const key = process.env.LITELLM_API_KEY || "";
  const model = process.env.LITELLM_MODEL || "gpt-5";
  const payload: Record<string, unknown> = { model, messages, stream: true };
  // Reasoning models (gpt-5 / o-series) "think" ~10s before the first token,
  // which reads as "not streaming". `minimal` effort starts output in <1s.
  if (/gpt-5|^o\d/i.test(model)) payload.reasoning_effort = "minimal";
  return fetch(`${url}/v1/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(payload),
  });
}

// Extract assistant content deltas from a buffer of OpenAI SSE text.
// Returns [accumulatedDelta, remainingBuffer].
export function parseSSEDeltas(buffer: string): { text: string; rest: string } {
  let text = "";
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  for (const line of lines) {
    const t = line.trim();
    if (!t.startsWith("data:")) continue;
    const data = t.slice(5).trim();
    if (data === "[DONE]") continue;
    try {
      const j = JSON.parse(data);
      const delta = j?.choices?.[0]?.delta?.content;
      if (delta) text += delta;
    } catch {
      /* keepalive / partial */
    }
  }
  return { text, rest };
}
