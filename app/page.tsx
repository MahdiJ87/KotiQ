import { Suspense } from "react";
import Link from "next/link";
import { requireUserPage } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { formatDateTime, formatRange } from "@/lib/format";
import { getCurrentAnnouncements } from "@/lib/announcements";
import CancelButton from "@/components/cancel-button";

// Home page. The outer part has no request data, so Next.js can send it
// instantly. Everything that reads the session cookie or the database sits
// inside <Suspense> and streams in (required when cacheComponents is on).
export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="mb-8 text-3xl font-bold">Home</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

async function Dashboard() {
  // Not logged in? requireUserPage sends the visitor to the login page.
  const user = await requireUserPage();

  // Facilities and this user's upcoming bookings come from PostgreSQL.
  // The three queries do not depend on each other, so they run at the same time.
  const [facilities, myReservations, latestAnnouncements] = await Promise.all([
    prisma.facility.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.reservation.findMany({
      where: { userId: user.id, status: "ACTIVE", endTime: { gt: new Date() } },
      include: { facility: { select: { name: true } } },
      orderBy: { startTime: "asc" },
    }),
    getCurrentAnnouncements(3),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <p className="font-semibold">Welcome, {user.name}</p>
        <p className="text-sm text-zinc-500">
          {user.email} · {user.role}
          {user.apartmentNumber ? ` · Apartment ${user.apartmentNumber}` : ""}
        </p>
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Latest announcements</h2>
          <Link href="/announcements" className="text-sm hover:underline">
            All announcements →
          </Link>
        </div>
        {latestAnnouncements.length === 0 ? (
          <p className="text-sm text-zinc-500">No announcements right now.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {latestAnnouncements.map((announcement) => (
              <li
                key={announcement.id}
                className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
              >
                <p className="font-medium">{announcement.title}</p>
                <p className="text-sm text-zinc-500">{formatDateTime(announcement.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">My upcoming reservations</h2>
        {myReservations.length === 0 ? (
          <p className="text-sm text-zinc-500">You have no upcoming reservations.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {myReservations.map((reservation) => (
              <li
                key={reservation.id}
                className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
              >
                <div>
                  <p className="font-medium">{reservation.facility.name}</p>
                  <p className="text-sm text-zinc-500">
                    {formatRange(reservation.startTime, reservation.endTime)}
                  </p>
                </div>
                <CancelButton reservationId={reservation.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Book a facility</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {facilities.map((facility) => (
            <li key={facility.id}>
              <Link
                href={`/facilities/${facility.id}`}
                className="block rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
              >
                <p className="font-medium">{facility.name}</p>
                {facility.description && (
                  <p className="text-sm text-zinc-500">{facility.description}</p>
                )}
                <p className="mt-2 text-sm font-medium">Book →</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
