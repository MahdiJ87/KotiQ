import { requireAdmin, requireUser } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { getCurrentAnnouncements, validateAnnouncement } from "@/lib/announcements";

// GET /api/announcements
// Any logged-in user: current (not archived) announcements, newest first.
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  const announcements = await getCurrentAnnouncements();
  return Response.json({ announcements });
}

// POST /api/announcements
// Admin only. Body (JSON): { "title": "...", "content": "..." }
export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const result = validateAnnouncement(body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }

  // The author is ALWAYS the logged-in admin. We never read authorId from
  // the body, otherwise someone could post in another person's name.
  const announcement = await prisma.announcement.create({
    data: { ...result.value, authorId: auth.user.id },
  });

  return Response.json({ announcement }, { status: 201 });
}
