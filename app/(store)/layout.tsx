import { requireStoreUser } from "@/lib/tenant";
import StoreShell from "@/components/StoreShell";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStoreUser(); // 未登录/非门店角色 → /login
  return <StoreShell user={user}>{children}</StoreShell>;
}
