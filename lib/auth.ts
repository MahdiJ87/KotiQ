import { randomBytes, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

// Name of the cookie that holds the session token in the browser.
export const SESSION_COOKIE_NAME = "kotiq_session";

// A session lasts 7 days (written in milliseconds).
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

// The user fields that are safe to return. passwordHash is never included.
const safeUserFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  apartmentNumber: true,
  isActive: true,
} as const;

// Turns a token into its SHA-256 hash. The database only ever sees this hash.
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Called after a successful login.
// 1) makes a random token, 2) saves its hash in the Session table,
// 3) sends the real token to the browser in an httpOnly cookie.
export async function createSession(userId: number): Promise<void> {
  // Housekeeping: remove sessions that have expired (for any user).
  // Doing it here, on login, is cheap and needs no scheduled job: the table
  // can never grow much bigger than the number of sessions from the last 7 days.
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true, // page JavaScript cannot read it
    sameSite: "lax", // not sent with requests started by other websites
    secure: process.env.NODE_ENV === "production", // HTTPS only when deployed
    path: "/", // sent with every request to this site
    expires: expiresAt,
  });
}

// Finds out who is making the current request.
// Returns the user (without passwordHash), or null if not logged in.
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: safeUserFields } },
  });

  if (!session) return null;

  // Expired session: remove it from the database and treat as logged out.
  if (session.expiresAt <= new Date()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  // A deactivated user is treated as logged out, even with a valid session.
  if (!session.user.isActive) return null;

  return session.user;
}

// The type of the value getCurrentUser returns when someone is logged in.
export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

// Called on logout: deletes the session row and clears the cookie.
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}