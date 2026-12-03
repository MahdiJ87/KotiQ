import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MAX_RANGE_MS = 31 * 24 * 60 * 60 * 1000;

// GET /api/facilities/:id/reservations?from=<ISO date>&to=<ISO date>
// Booked times for one facility, used to show availability.
// Other residents' names are NOT returned, only the times (privacy).
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Not logged in." }, { status: 401 });
  }

  const { id } = await params;
  const facilityId = Number(id);
  if (!Number.isInteger(facilityId)) {
    return Response.json({ error: "Invalid facility id." }, { status: 400 });
  }

  const url = new URL(request.url);
  const from = new Date(url.searchParams.get("from") ?? "");
  const to = new Date(url.searchParams.get("to") ?? "");

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) {
    return Response.json({ error: "Give valid from and to dates." }, { status: 400 });
  }
  if (to.getTime() - from.getTime() > MAX_RANGE_MS) {
    return Response.json({ error: "Range can be at most 31 days." }, { status: 400 });
  }

  const reservations = await prisma.reservation.findMany({
    where: {
      facilityId,
      status: "ACTIVE",
      startTime: { lt: to },
      endTime: { gt: from },
    },
    orderBy: { startTime: "asc" },
    select: { id: true, startTime: true, endTime: true, userId: true },
  });

  return Response.json({
    reservations: reservations.map((r) => ({
      id: r.id,
      startTime: r.startTime,
      endTime: r.endTime,
      isMine: r.userId === user.id,
    })),
  });
}
