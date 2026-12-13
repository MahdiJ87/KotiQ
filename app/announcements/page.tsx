import { Suspense } from "react";
import { requireUserPage } from "@/lib/authorization";
import { getCurrentAnnouncements } from "@/lib/announcements";
import { formatDateTime } from "@/lib/format";
import AnnouncementForm from "@/components/announcement-form";
import ArchiveButton from "@/components/archive-button";

// /announcements : everyone reads; an admin also sees the form and
// the Archive buttons.
export default function AnnouncementsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="mb-8 text-3xl font-bold">Announcements</h1>
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <AnnouncementList />
      </Suspense>
    </main>
  );
}

async function AnnouncementList() {
  const user = await requireUserPage();
  const isAdmin = user.role === "ADMIN";
  const announcements = await getCurrentAnnouncements();

  return (
    <div className="flex flex-col gap-8">
      {isAdmin && <AnnouncementForm />}

      {announcements.length === 0 ? (
        <p className="text-sm text-zinc-500">No announcements right now.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {announcements.map((announcement) => (
            <li
              key={announcement.id}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">{announcement.title}</h2>
                  <p className="text-sm text-zinc-500">
                    {formatDateTime(announcement.createdAt)} · {announcement.author.name}
                  </p>
                </div>
                {isAdmin && <ArchiveButton announcementId={announcement.id} />}
              </div>
              {/* whitespace-pre-line keeps the admin's line breaks.
                  React escapes the text, so HTML in it is shown, not run. */}
              <p className="mt-3 whitespace-pre-line">{announcement.content}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
