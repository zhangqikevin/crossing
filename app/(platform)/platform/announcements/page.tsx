import { prisma } from "@/lib/db";
import { requirePlatformUser } from "@/lib/tenant";
import { PageHeader } from "@/components/ui";
import AnnouncementForm, { type AnnouncementRow } from "@/components/AnnouncementForm";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  await requirePlatformUser();
  const list = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" } });
  const rows: AnnouncementRow[] = list.map((a) => ({
    id: a.id,
    title: a.title,
    body: a.body,
    level: a.level,
    active: a.active,
    createdAt: a.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Broadcast" title="Announcements" subtitle="Publish updates to every store workbench." />
      <AnnouncementForm initial={rows} />
    </div>
  );
}
