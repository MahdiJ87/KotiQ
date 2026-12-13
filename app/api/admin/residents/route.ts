import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/authorization";
import { prisma } from "@/lib/prisma";
import { BCRYPT_COST, isUniqueViolation, residentFields, validateNewResident } from "@/lib/users";

const EMAIL_TAKEN = { error: "A user with this email already exists." };

// GET /api/admin/residents
// Admin only: all resident accounts, active and deactivated.
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const residents = await prisma.user.findMany({
    where: { role: "RESIDENT" },
    select: residentFields,
    orderBy: [{ apartmentNumber: "asc" }, { name: "asc" }],
  });

  return Response.json({ residents });
}

// POST /api/admin/residents
// Admin only. Body (JSON):
// { "name": "...", "email": "...", "apartmentNumber": "A 12", "password": "..." }
// The admin gives the resident this first password in person.
export async function POST(request: Request) {
  // 1. Only an admin may create accounts (401 / 403 otherwise).
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  // 2. Read and validate the body.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const result = validateNewResident(body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  const { name, email, apartmentNumber, password } = result.value;

  // 3. Friendly check first: is the email already used?
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return Response.json(EMAIL_TAKEN, { status: 409 });
  }

  // 4. Hash the password. Only the hash is stored, never the password.
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  // 5. Create the account. The @unique on email is the real guarantee:
  //    if two admins create the same email at the same moment, the database
  //    refuses the second one, and we turn that into the same 409 message
  //    (same idea as the reservation overlap rule).
  try {
    const resident = await prisma.user.create({
      data: { name, email, apartmentNumber, passwordHash, role: "RESIDENT" },
      select: residentFields,
    });
    return Response.json({ resident }, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return Response.json(EMAIL_TAKEN, { status: 409 });
    }
    throw error;
  }
}
