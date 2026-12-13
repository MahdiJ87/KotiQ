import { requireAdmin } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { residentFields } from "@/lib/users";

// POST /api/admin/residents/:id/status
// Admin only. Body (JSON): { "isActive": false }  (or true to reactivate)
//
// We never DELETE a user: their old reservations and announcements point to
// them (onDelete: Restrict), and the history should stay correct.
// Deactivating does three things in ONE transaction (all or nothing):
//   1. isActive = false  -> login and getCurrentUser refuse this user
//   2. delete their sessions -> they are logged out immediately
//   3. cancel their FUTURE active reservations -> the times become free
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId)) {
    return Response.json({ error: "Invalid user id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const { isActive } = (body ?? {}) as { isActive?: unknown };
  if (typeof isActive !== "boolean") {
    return Response.json({ error: "isActive must be true or false." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.role !== "RESIDENT") {
    // Admin accounts cannot be changed here, so an admin can never lock
    // themselves (or the only admin) out by accident.
    return Response.json({ error: "Resident not found." }, { status: 404 });
  }

  if (isActive) {
    const resident = await prisma.user.update({
      where: { id: userId },
      data: { isActive: true },
      select: residentFields,
    });
    return Response.json({ resident, cancelledReservations: 0 });
  }

  const now = new Date();
  const [resident, , cancelled] = await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
      select: residentFields,
    }),
    prisma.session.deleteMany({ where: { userId } }),
    prisma.reservation.updateMany({
      where: { userId, status: "ACTIVE", endTime: { gt: now } },
      data: { status: "CANCELLED", cancelledAt: now },
    }),
  ]);

  return Response.json({ resident, cancelledReservations: cancelled.count });
}
