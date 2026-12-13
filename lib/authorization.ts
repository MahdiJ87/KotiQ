import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";

// Authorization = "is this person ALLOWED to do this?"
// (Authentication = "who is this person?" -> that is getCurrentUser in lib/auth.ts.)
//
// Every protected API route and page used to repeat the same few lines:
//   const user = await getCurrentUser();
//   if (!user) return 401 ...
// These helpers keep that check in ONE place, so it cannot be forgotten or
// written slightly differently in different files.

// ---------------------------------------------------------------------------
// For API routes (app/api/...): they must RETURN a Response, so the helper
// gives back either the user, or a ready-made error Response.
//
// Usage in a route:
//   const auth = await requireUser();
//   if (!auth.ok) return auth.response;
//   const user = auth.user;
// ---------------------------------------------------------------------------

type AuthResult =
  | { ok: true; user: CurrentUser }
  | { ok: false; response: Response };

// Any logged-in, active user. Otherwise 401 Unauthorized.
export async function requireUser(): Promise<AuthResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: Response.json({ error: "Not logged in." }, { status: 401 }),
    };
  }
  return { ok: true, user };
}

// Only an ADMIN.
// Not logged in -> 401 Unauthorized ("tell me who you are").
// Logged in but not an admin -> 403 Forbidden ("I know who you are, and no").
export async function requireAdmin(): Promise<AuthResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;

  if (auth.user.role !== "ADMIN") {
    return {
      ok: false,
      response: Response.json({ error: "Only an admin can do this." }, { status: 403 }),
    };
  }
  return auth;
}

// ---------------------------------------------------------------------------
// For pages (app/.../page.tsx): a page cannot return a JSON error, so instead
// we send the visitor somewhere else with redirect(). redirect() stops the
// rendering immediately (it throws internally), so code after it never runs.
// ---------------------------------------------------------------------------

// Not logged in -> go to the login page.
export async function requireUserPage(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// Not logged in -> login page. Logged in but not admin -> home page.
export async function requireAdminPage(): Promise<CurrentUser> {
  const user = await requireUserPage();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
