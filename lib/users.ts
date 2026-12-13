// Rules and helpers for user accounts, shared by the admin API routes.

// The user fields that are safe to send to the browser (never passwordHash).
export const residentFields = {
  id: true,
  name: true,
  email: true,
  apartmentNumber: true,
  isActive: true,
  createdAt: true,
} as const;

// bcrypt "cost": the hash is repeated 2^12 times. Slow on purpose, so that
// someone who steals the database cannot quickly guess passwords.
export const BCRYPT_COST = 12;

// bcrypt only looks at the first 72 bytes of a password, so longer
// passwords would be silently cut. We reject them instead.
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

// A simple email check: something@something.something, no spaces.
// (Perfect email validation is impossible with a regex; this catches typos.)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type NewResidentInput = {
  name: string;
  email: string;
  apartmentNumber: string;
  password: string;
};

// Checks the body of "create resident". Returns either clean values,
// or an error message for the admin. Never trusts the browser.
export function validateNewResident(
  body: unknown,
): { ok: true; value: NewResidentInput } | { ok: false; error: string } {
  const { name, email, apartmentNumber, password } = (body ?? {}) as Record<string, unknown>;

  if (typeof name !== "string" || typeof email !== "string" ||
      typeof apartmentNumber !== "string" || typeof password !== "string") {
    return { ok: false, error: "Name, email, apartment and password are required." };
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase(); // emails are stored lowercase
  const cleanApartment = apartmentNumber.trim().toUpperCase(); // "a 12" stays readable as "A 12"

  if (cleanName.length < 1 || cleanName.length > 100) {
    return { ok: false, error: "Name must be 1–100 characters." };
  }
  if (!EMAIL_PATTERN.test(cleanEmail) || cleanEmail.length > 254) {
    return { ok: false, error: "Please give a valid email address." };
  }
  if (cleanApartment.length < 1 || cleanApartment.length > 10) {
    return { ok: false, error: "Apartment must be 1–10 characters, for example A 12." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return { ok: false, error: "Password is too long (max 72 bytes)." };
  }

  return {
    ok: true,
    value: { name: cleanName, email: cleanEmail, apartmentNumber: cleanApartment, password },
  };
}

// True if the database refused a row because a @unique value already exists
// (here: two users with the same email). Prisma calls this error P2002;
// PostgreSQL itself calls it 23505.
export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const e = error as { code?: unknown; message?: unknown };
  if (e.code === "P2002" || e.code === "23505") return true;
  return typeof e.message === "string" && e.message.includes("Unique constraint");
}
