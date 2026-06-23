import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/tenant";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// List the current user's chat sessions (newest first).
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const sessions = await prisma.chatSession.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, updatedAt: true },
    take: 200,
  });
  return NextResponse.json({ sessions });
}

// Create a new chat session.
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const s = await prisma.chatSession.create({
    data: { userId: user.id, tenantId: user.tenantId, title: "New chat" },
    select: { id: true, title: true, updatedAt: true },
  });
  return NextResponse.json({ session: s });
}
