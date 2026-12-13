import { Suspense } from "react";
import { requireAdminPage } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { residentFields } from "@/lib/users";
import { formatDateTime } from "@/lib/format";
import CreateResidentForm from "@/components/create-resident-form";
import ResidentStatusButton from "@/components/resident-status-button";

// /admin/residents : the admin creates and deactivates resident accounts.
// Same pattern as the other pages: static frame + data inside <Suspense>.
export default function ResidentsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="mb-8 text-3xl font-bold">Residents</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <ResidentsAdmin />
      </Suspense>
    </main>
  );
}

async function ResidentsAdmin() {
  // Not logged in -> /login. Logged in but not admin -> /.
  // The API routes check this AGAIN: hiding a page is not security,
  // the server-side check on every request is.
  await requireAdminPage();

  const residents = await prisma.user.findMany({
    where: { role: "RESIDENT" },
    select: residentFields,
    orderBy: [{ apartmentNumber: "asc" }, { name: "asc" }],
  });

  return (
    <div className="flex flex-col gap-8">
      <CreateResidentForm />

      <section>
        <h2 className="mb-4 text-xl font-semibold">All residents ({residents.length})</h2>
        {residents.length === 0 ? (
          <p className="text-sm text-zinc-500">No residents yet. Create the first one above.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {residents.map((resident) => (
              <li
                key={resident.id}
                className={`flex items-center justify-between gap-4 rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800 ${
                  resident.isActive ? "" : "opacity-60"
                }`}
              >
                <div>
                  <p className="font-medium">
                    {resident.name}
                    {!resident.isActive && (
                      <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-xs dark:bg-zinc-800">
                        Deactivated
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-zinc-500">
                    Apartment {resident.apartmentNumber ?? "–"} · {resident.email} · added{" "}
                    {formatDateTime(resident.createdAt)}
                  </p>
                </div>
                <ResidentStatusButton residentId={resident.id} isActive={resident.isActive} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
