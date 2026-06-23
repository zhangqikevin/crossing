import { requirePlatformUser } from "@/lib/tenant";
import ConsoleShell from "@/components/ConsoleShell";

export const dynamic = "force-dynamic";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePlatformUser(); // 未登录/非平台运营 → /platform/login
  return <ConsoleShell user={user}>{children}</ConsoleShell>;
}
