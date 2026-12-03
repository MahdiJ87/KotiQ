import { destroySession } from "@/lib/auth";

// POST /api/auth/logout
// Deletes the session from the database and clears the cookie.
// Safe to call even when already logged out.
export async function POST() {
  await destroySession();
  return Response.json({ ok: true });
}