import { requireAdmin } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";

// POST /api/announcements/:id/archive
// Admin only. Hides an announcement from residents.
// Archive instead of delete: the row stays in the database (history),
// the same idea as CANCELLED reservations.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const announcementId = Number(id);
  if (!Number.isInteger(announcementId)) {
    return Response.json({ error: "Invalid announcement id." }, { status: 400 });
  }

  const announcement = await prisma.announcement.findUnique({ where: { id: announcementId } });
  if (!announcement) {
    return Response.json({ error: "Announcement not found." }, { status: 404 });
  }

  // Already archived: nothing to do, report success (idempotent).
  if (announcement.isArchived) {
    return Response.json({ announcement });
  }

  const updated = await prisma.announcement.update({
    where: { id: announcementId },
    data: { isArchived: true },
  });

  return Response.json({ announcement: updated });
}
