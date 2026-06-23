import { requireStoreUser } from "@/lib/tenant";
import { prisma } from "@/lib/db";
import AgentWorkspace from "@/components/AgentWorkspace";

export const dynamic = "force-dynamic";

export default async function AgentPage() {
  const user = await requireStoreUser();
  const sessions = await prisma.chatSession.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, updatedAt: true },
    take: 200,
  });
  return <AgentWorkspace initialSessions={sessions.map((s) => ({ ...s, updatedAt: s.updatedAt.toISOString() }))} />;
}
