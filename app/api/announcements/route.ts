import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isPlatformOps } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/usage";

const ALLOWED_LEVELS = ["INFO", "IMPORTANT"];

// Platform ops author global announcements visible to all stores.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isPlatformOps(user)) return NextResponse.json({ error: "Not permitted" }, { status: 403 });
  const b = await req.json().catch(() => ({}) as Record<string, unknown>);
  const title = String((b as { title?: unknown }).title ?? "").trim();
  const body = String((b as { body?: unknown }).body ?? "").trim();
  if (!title || !body) return NextResponse.json({ error: "Title and body are required" }, { status: 400 });
  const level = String((b as { level?: unknown }).level ?? "INFO");
  const announcement = await prisma.announcement.create({
    data: { title, body, level: ALLOWED_LEVELS.includes(level) ? level : "INFO", active: true, authorId: user.id },
  });
  await audit(null, user.id, "ANNOUNCE_CREATE", title);
  return NextResponse.json({ ok: true, announcement });
}
