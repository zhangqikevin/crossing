import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifySession } from "@/lib/auth";

// 签名会话 cookie（HMAC 防伪；服务端按 uid 重新加载用户）。
export const SESSION_COOKIE = "crossing_session";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: string; // CLERK | OWNER | PLATFORM_OPS
  tenantId: string | null;
  tenantName: string | null;
  tenantType: string | null; // SELF | FRANCHISE | TOOL —— Crossing 自营门店为 SELF
  storeId: string | null;
  storeName: string | null;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const session = verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null; // 无有效签名会话 → 未登录

  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    include: { tenant: true, store: true },
  });
  if (!user) return null;

  // 绑定会话 aud 与角色：平台令牌仅平台运营，门店令牌仅门店角色。
  if (session.aud === "platform" && user.role !== "PLATFORM_OPS") return null;
  if (session.aud === "store" && user.role !== "CLERK" && user.role !== "OWNER") return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    tenantName: user.tenant?.name ?? null,
    tenantType: user.tenant?.type ?? null,
    storeId: user.storeId,
    storeName: user.store?.name ?? null,
  };
}

export function isPlatformOps(user: { role: string }) {
  return user.role === "PLATFORM_OPS";
}

// 行级隔离过滤：平台运营见全部；其余仅限本租户。
export function tenantScope(user: {
  role: string;
  tenantId: string | null;
}): { tenantId?: string } {
  if (isPlatformOps(user)) return {};
  return { tenantId: user.tenantId ?? "__no_tenant__" };
}

const STORE_ROLES = ["CLERK", "OWNER"];

// 门店守卫：未登录或非门店角色 → 门店登录页。
export async function requireStoreUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || !STORE_ROLES.includes(user.role)) redirect("/login");
  return user!;
}

// 平台守卫：未登录或非平台运营 → 平台登录页。
export async function requirePlatformUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || !isPlatformOps(user)) redirect("/platform/login");
  return user!;
}

// 老板守卫：先要是门店用户，再要是 OWNER。店员 → 回工作台。
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireStoreUser();
  if (user.role !== "OWNER") redirect("/workbench");
  return user;
}
