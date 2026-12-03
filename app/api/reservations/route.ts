import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findOverlappingReservation, isOverlapError } from "@/lib/reservations";

const ALREADY_BOOKED = {
  error: "This time is already booked. Please choose another time.",
};

// GET /api/reservations
// The logged-in user's upcoming active reservations.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Not logged in." }, { status: 401 });
  }

  const reservations = await prisma.reservation.findMany({
    where: { userId: user.id, status: "ACTIVE", endTime: { gt: new Date() } },
    include: { facility: { select: { id: true, name: true } } },
    orderBy: { startTime: "asc" },
  });

  return Response.json({ reservations });
}

// POST /api/reservations
// Body (JSON): { "facilityId": 1, "startTime": "<ISO date>", "endTime": "<ISO date>" }
export async function POST(request: Request) {
  // 1. Must be logged in.
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Not logged in." }, { status: 401 });
  }

  // 2. Read and validate the body.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const { facilityId, startTime, endTime } = (body ?? {}) as {
    facilityId?: unknown;
    startTime?: unknown;
    endTime?: unknown;
  };

  if (typeof facilityId !== "number" || !Number.isInteger(facilityId)) {
    return Response.json({ error: "facilityId must be a whole number." }, { status: 400 });
  }
  if (typeof startTime !== "string" || typeof endTime !== "string") {
    return Response.json({ error: "startTime and endTime are required." }, { status: 400 });
  }

  const start = new Date(startTime);
  const end = new Date(endTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return Response.json({ error: "Invalid date or time." }, { status: 400 });
  }
  if (end <= start) {
    return Response.json({ error: "End time must be after start time." }, { status: 400 });
  }
  if (start < new Date()) {
    return Response.json({ error: "You cannot book a time in the past." }, { status: 400 });
  }

  // 3. The facility must exist and be in use.
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility || !facility.isActive) {
    return Response.json({ error: "Facility not found." }, { status: 404 });
  }

  // 4. First check: look for an overlapping booking to give a friendly message.
  const overlapping = await findOverlappingReservation(facilityId, start, end);
  if (overlapping) {
    return Response.json(ALREADY_BOOKED, { status: 409 });
  }

  // 5. Create the reservation. If two people book the same time at the same
  //    moment, both can pass step 4, but PostgreSQL's rule lets only one in.
  //    The other gets error 23P01, which we turn into the same 409 message.
  try {
    const reservation = await prisma.reservation.create({
      data: { facilityId, userId: user.id, startTime: start, endTime: end },
    });
    return Response.json({ reservation }, { status: 201 });
  } catch (error) {
    if (isOverlapError(error)) {
      return Response.json(ALREADY_BOOKED, { status: 409 });
    }
    throw error;
  }
}
