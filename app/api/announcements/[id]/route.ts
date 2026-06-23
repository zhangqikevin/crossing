import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isPlatformOps } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/usage";

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user || !isPlatformOps(user)) return NextResponse.json({ error: "Not permitted" }, { status: 403 });
  const b = await req.json().catch(() => ({}) as Record<string, unknown>);
  const data: Record<string, unknown> = {};
  if (typeof (b as { active?: boolean }).active === "boolean") data.active = (b as { active: boolean }).active;
  if (typeof (b as { title?: string }).title === "string") data.title = (b as { title: string }).title;
  if (typeof (b as { body?: string }).body === "string") data.body = (b as { body: string }).body;
  if (typeof (b as { level?: string }).level === "string") data.level = (b as { level: string }).level;
  if (Object.keys(data).length === 0) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  await prisma.announcement.update({ where: { id }, data });
  await audit(null, user.id, "ANNOUNCE_UPDATE", id);
  return NextResponse.json({ ok: true });
}
