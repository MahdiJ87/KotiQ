import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LogoutButton from "@/components/logout-button";

// Home page. The outer part has no request data, so Next.js can send it
// instantly. Everything that reads the session cookie or the database sits
// inside <Suspense> and streams in (required when cacheComponents is on).
export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="mb-8 text-3xl font-bold">KotiQ</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

async function Dashboard() {
  // Not logged in? Send the visitor to the login page.
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Facilities come straight from the PostgreSQL database.
  const facilities = await prisma.facility.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex flex-col gap-8">
      <section className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <div>
          <p className="font-semibold">Welcome, {user.name}</p>
          <p className="text-sm text-zinc-500">
            {user.email} · {user.role}
            {user.apartmentNumber ? ` · Apartment ${user.apartmentNumber}` : ""}
          </p>
        </div>
        <LogoutButton />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Shared facilities</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {facilities.map((facility) => (
            <li
              key={facility.id}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <p className="font-medium">{facility.name}</p>
              {facility.description && (
                <p className="text-sm text-zinc-500">{facility.description}</p>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-zinc-500">Booking is coming in the next step.</p>
      </section>
    </div>
  );
}
