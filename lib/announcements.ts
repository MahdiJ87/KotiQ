import { prisma } from "@/lib/prisma";

const MAX_TITLE = 120;
const MAX_CONTENT = 5000;

// Current (not archived) announcements, newest first, with the author's name.
// Used by the API route, the announcements page and the home page, so the
// query is written once. `take` limits how many (the home page shows 3).
export function getCurrentAnnouncements(take?: number) {
  return prisma.announcement.findMany({
    where: { isArchived: false },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      title: true,
      content: true,
      createdAt: true,
      author: { select: { name: true } }, // only the name, nothing else about the admin
    },
  });
}

// Checks the body of "create announcement".
export function validateAnnouncement(
  body: unknown,
): { ok: true; value: { title: string; content: string } } | { ok: false; error: string } {
  const { title, content } = (body ?? {}) as Record<string, unknown>;

  if (typeof title !== "string" || typeof content !== "string") {
    return { ok: false, error: "Title and content are required." };
  }

  const cleanTitle = title.trim();
  const cleanContent = content.trim();

  if (cleanTitle.length < 1 || cleanTitle.length > MAX_TITLE) {
    return { ok: false, error: `Title must be 1–${MAX_TITLE} characters.` };
  }
  if (cleanContent.length < 1 || cleanContent.length > MAX_CONTENT) {
    return { ok: false, error: `Content must be 1–${MAX_CONTENT} characters.` };
  }

  return { ok: true, value: { title: cleanTitle, content: cleanContent } };
}
