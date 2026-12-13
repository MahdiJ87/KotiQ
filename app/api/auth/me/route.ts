import { requireUser } from "@/lib/authorization";

// GET /api/auth/me
// Returns the logged-in user, or 401 if nobody is logged in.
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  return Response.json({ user: auth.user });
}
