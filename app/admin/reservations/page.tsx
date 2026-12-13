import { Suspense } from "react";
import { requireAdminPage } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { formatRange } from "@/lib/format";
import CancelButton from "@/components/cancel-button";

// /admin/reservations : every upcoming active reservation, for all
// residents. Only the admin sees names here; residents only ever see
// "Booked" for other people's times (privacy).
export default function AdminReservationsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="mb-8 text-3xl font-bold">All upcoming reservations</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ReservationList />
      </Suspense>
    </main>
  );
}

async function ReservationList() {
  await requireAdminPage();

  const reservations = await prisma.reservation.findMany({
    where: { status: "ACTIVE", endTime: { gt: new Date() } },
    include: {
      facility: { select: { name: true } },
      user: { select: { name: true, apartmentNumber: true } },
    },
    orderBy: { startTime: "asc" },
    take: 200, // a safety limit so the page never becomes huge
  });

  if (reservations.length === 0) {
    return <p className="text-sm text-zinc-500">No upcoming reservations.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {reservations.map((reservation) => (
        <li
          key={reservation.id}
          className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
        >
          <div>
            <p className="font-medium">
              {reservation.facility.name} · {formatRange(reservation.startTime, reservation.endTime)}
            </p>
            <p className="text-sm text-zinc-500">
              {reservation.user.name}
              {reservation.user.apartmentNumber ? ` · Apartment ${reservation.user.apartmentNumber}` : ""}
            </p>
          </div>
          {/* The cancel route already allows an ADMIN to cancel any reservation. */}
          <CancelButton reservationId={reservation.id} />
        </li>
      ))}
    </ul>
  );
}
