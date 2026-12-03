import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/reservations/:id/cancel
// A resident can cancel their own reservation. An admin can cancel any.
// The row is kept (status CANCELLED) so there is a history of bookings.
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Not logged in." }, { status: 401 });
  }

  const { id } = await params;
  const reservationId = Number(id);
  if (!Number.isInteger(reservationId)) {
    return Response.json({ error: "Invalid reservation id." }, { status: 400 });
  }

  const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
  if (!reservation) {
    return Response.json({ error: "Reservation not found." }, { status: 404 });
  }

  // 403 Forbidden: logged in, but not allowed to touch this reservation.
  if (reservation.userId !== user.id && user.role !== "ADMIN") {
    return Response.json({ error: "You can only cancel your own reservations." }, { status: 403 });
  }

  // Already cancelled: nothing to do, report success (idempotent).
  if (reservation.status === "CANCELLED") {
    return Response.json({ reservation });
  }

  const updated = await prisma.reservation.update({
    where: { id: reservationId },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });

  return Response.json({ reservation: updated });
}
