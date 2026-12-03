import { getCurrentUser } from "@/lib/auth";

// GET /api/auth/me
// Returns the logged-in user, or 401 if nobody is logged in.
export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Not logged in." }, { status: 401 });
  }

  return Response.json({ user });
}
