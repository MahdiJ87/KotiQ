# KotiQ

KotiQ is a web application for apartment residents to reserve shared building
facilities (Sauna, Laundry Room, Drying Room, Gathering Room) and read building
announcements. An administrator manages resident accounts, announcements and
reservations.

The most important rule: **a facility can never be double-booked**. This is
enforced twice: a friendly check in the API, and a PostgreSQL exclusion
constraint that makes overlapping active reservations impossible even if two
people book at the same moment.

## Features

**Residents**
- Log in and log out (database sessions, httpOnly cookie)
- See facilities and the booked times for any day
- Book a time; overlapping bookings are rejected, back-to-back bookings are allowed
- See and cancel their own upcoming reservations
- Read current announcements

**Administrator**
- Create resident accounts (name, email, apartment, first password)
- Deactivate / reactivate residents (deactivating logs them out and cancels their upcoming reservations)
- Publish and archive announcements
- See all upcoming reservations with resident names, and cancel any of them

## Technologies

| Part | Technology |
|------|------------|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Next.js Route Handlers (`app/api/...`), Node.js 24 |
| Database | PostgreSQL, Prisma ORM 7 with the `pg` driver adapter |
| Security | bcrypt password hashing (cost 12), SHA-256 hashed session tokens |

## Project structure

```
app/                  pages and API routes (Next.js App Router)
  api/                JSON API: auth, reservations, facilities, announcements, admin
  admin/              admin pages: residents, all reservations
  announcements/      announcements page
  facilities/[id]/    booking page of one facility
  login/              login page
components/           React components (client components for forms and buttons)
lib/                  server logic: auth, authorization, prisma, validation, formatting
prisma/               schema, migrations, seed script
docs/                 planning and design documents
```

## Running locally

Requirements: Node.js 24, PostgreSQL running locally.

1. Install dependencies:
   ```
   npm install
   ```
2. Create a file `.env` in the project root (it is not in Git):
   ```
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/kotiq_dev"
   SEED_ADMIN_EMAIL="admin@example.com"
   SEED_ADMIN_PASSWORD="choose-a-strong-password"
   ```
3. Create the tables, generate the Prisma client and add the facilities and the admin user:
   ```
   npx prisma migrate deploy
   npx prisma generate
   npx prisma db seed
   ```
4. Start the development server and open http://localhost:3000:
   ```
   npm run dev
   ```
5. Log in as the admin, create a resident on the **Residents** page, then log in as that resident in another browser to book.

## Documentation

- [Requirements (original plan)](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Database design](docs/database.md) and [ERD](docs/erd.md)
- [API reference](docs/api.md)
- [Roadmap and status](docs/roadmap.md)

## Author

Mahdi Jabbary
