import { prisma } from "@/lib/prisma";

// Returns an ACTIVE reservation for this facility that overlaps [start, end),
// or null if the time is free.
// Two time ranges overlap when each one starts before the other one ends.
// Back-to-back is allowed: 18:00-19:00 and 19:00-20:00 do NOT overlap.
export function findOverlappingReservation(facilityId: number, start: Date, end: Date) {
  return prisma.reservation.findFirst({
    where: {
      facilityId,
      status: "ACTIVE",
      startTime: { lt: end },
      endTime: { gt: start },
    },
  });
}

// True if an error came from our PostgreSQL rule "Reservation_no_overlap"
// (error code 23P01 = exclusion violation). Prisma wraps database errors in
// its own error objects, so we look through the message, metadata and cause.
export function isOverlapError(error: unknown): boolean {
  const seen = new Set<unknown>();

  function search(value: unknown, depth: number): boolean {
    if (value === null || value === undefined || depth > 5 || seen.has(value)) return false;
    if (typeof value === "string") {
      return value.includes("23P01") || value.includes("Reservation_no_overlap");
    }
    if (typeof value !== "object") return false;
    seen.add(value);

    const record = value as Record<string, unknown>;
    return ["message", "code", "meta", "cause", "originalCode", "originalMessage"].some(
      (key) => search(record[key], depth + 1),
    ) || Object.values(record).some((v) => search(v, depth + 1));
  }

  return search(error, 0);
}
