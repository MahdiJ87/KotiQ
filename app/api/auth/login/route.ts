import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

// A real bcrypt hash of a random throwaway password, made once when the
// server starts. Used only to keep failed logins equally slow (see below).
const dummyHashPromise = bcrypt.hash("kotiq-dummy-password-never-used", 12);

const INVALID_LOGIN = { error: "Invalid email or password." };

// POST /api/auth/login
// Body (JSON): { "email": "...", "password": "..." }
export async function POST(request: Request) {
  // 1. Read the body. request.json() throws if the body is not valid JSON.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  // 2. Check that email and password exist and are text.
  const { email, password } = (body ?? {}) as { email?: unknown; password?: unknown };
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return Response.json({ error: "Email and password are required." }, { status: 400 });
  }

  // 3. Emails are stored lowercase, so compare in lowercase.
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
  });

  // 4. Compare the password. If the user does not exist, compare against
  //    the dummy hash anyway, so the response takes the same time.
  const hashToCheck = user?.passwordHash ?? (await dummyHashPromise);
  const passwordIsCorrect = await bcrypt.compare(password, hashToCheck);

  if (!user || !passwordIsCorrect || !user.isActive) {
    return Response.json(INVALID_LOGIN, { status: 401 });
  }

  // 5. Create the session and set the cookie.
  await createSession(user.id);

  // 6. Send back the user, without passwordHash.
  return Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      apartmentNumber: user.apartmentNumber,
    },
  });
}