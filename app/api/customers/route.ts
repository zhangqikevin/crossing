import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, tenantScope } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import { audit } from "@/lib/usage";

// GET ?q= — tenant-scoped customer search (powers picker + directory live filter).
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No session user" }, { status: 401 });
  if (!user.tenantId) return NextResponse.json({ customers: [] });
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const customers = await prisma.customer.findMany({
    where: { ...tenantScope(user), ...(q ? { name: { contains: q } } : {}) },
    orderBy: { updatedAt: "desc" },
    take: 10,
  });
  return NextResponse.json({ customers });
}

const ALLOWED_TYPES = ["SELLER", "BUYER", "BOTH"];

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "No session user" }, { status: 401 });
  if (!user.tenantId) return NextResponse.json({ error: "Platform ops have no store; cannot add customers" }, { status: 403 });

  const b = await req.json().catch(() => ({}) as Record<string, unknown>);
  const name = String((b as { name?: unknown }).name ?? "").trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  const type = String((b as { type?: unknown }).type ?? "SELLER");
  const customer = await prisma.customer.create({
    data: {
      tenantId: user.tenantId,
      storeId: user.storeId ?? null,
      name,
      contact: (b as { contact?: string }).contact || null,
      type: ALLOWED_TYPES.includes(type) ? type : "SELLER",
      notes: (b as { notes?: string }).notes || null,
    },
  });
  await audit(user.tenantId, user.id, "CUSTOMER_CREATE", name);
  return NextResponse.json({ ok: true, customer });
}
