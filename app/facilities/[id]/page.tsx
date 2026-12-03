import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import BookingPanel from "@/components/booking-panel";

// /facilities/1, /facilities/2, ... : the booking page for one facility.
// [id] in the folder name means this part of the URL is a variable.
export default function FacilityPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 hover:underline">
        ← Back to facilities
      </Link>
      <Suspense fallback={<p className="mt-6 text-zinc-500">Loading…</p>}>
        <FacilityBooking params={params} />
      </Suspense>
    </main>
  );
}

async function FacilityBooking({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const facilityId = Number(id);
  if (!Number.isInteger(facilityId)) notFound();

  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility || !facility.isActive) notFound();

  return (
    <div className="mt-6 flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">{facility.name}</h1>
        {facility.description && <p className="text-zinc-500">{facility.description}</p>}
      </div>
      <BookingPanel facilityId={facility.id} />
    </div>
  );
}
