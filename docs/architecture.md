# KotiQ Architecture

## System overview

```
Browser (React)
   │  pages (HTML streamed from the server) + fetch() calls to the JSON API
   ▼
Next.js server (Node.js)
   ├─ Server Components  app/**/page.tsx   read the database directly
   ├─ Route Handlers     app/api/**/route.ts   JSON API for forms and buttons
   └─ lib/               auth, authorization, validation, Prisma client
   │
   ▼
PostgreSQL (via Prisma ORM 7 + pg driver adapter)
```

One Next.js project contains both the frontend and the backend. Pages that
show data are **Server Components**: they run on the server and read the
database with Prisma. Forms and buttons are small **Client Components**
(`"use client"`) that call the JSON API with `fetch()` and then call
`router.refresh()` so the server components load fresh data.

## Technology stack

- Frontend: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- Backend: Next.js Route Handlers, TypeScript
- Database: PostgreSQL, Prisma ORM 7

## Authentication (who are you?)

- Login (`POST /api/auth/login`): the email is lowercased, the password is
  checked with bcrypt. A failed login always gives the same message and takes
  the same time (a dummy hash is compared when the email does not exist).
- On success a random 32-byte token is created. The browser receives the token
  in the httpOnly cookie `kotiq_session`; the database stores only its SHA-256
  hash in the `Session` table. A stolen database therefore contains no usable tokens.
- `getCurrentUser()` (lib/auth.ts) reads the cookie, hashes it, finds the
  session, and refuses expired sessions and deactivated users.
- Expired sessions are deleted on every login, so the table stays small.

## Authorization (are you allowed?)

`lib/authorization.ts` has four helpers built on `getCurrentUser()`:

| Helper | Used in | Not logged in | Wrong role |
|--------|---------|---------------|------------|
| `requireUser()` | API routes | 401 JSON | – |
| `requireAdmin()` | API routes | 401 JSON | 403 JSON |
| `requireUserPage()` | pages | redirect to /login | – |
| `requireAdminPage()` | pages | redirect to /login | redirect to / |

Hiding a link is not security: every admin API route checks the role again on
the server.

## Rendering with Cache Components

`next.config.ts` enables `cacheComponents`. Anything that reads cookies or the
session must be inside `<Suspense>`. Every page therefore renders a static
frame (title, layout) immediately and streams the user-specific part in. The
header in `app/layout.tsx` follows the same rule.

## Main data flow: making a reservation

```
Resident picks date and time (BookingPanel, client)
   ↓ POST /api/reservations { facilityId, startTime, endTime }
requireUser()                         → 401 if not logged in
Validate body (types, end > start, not in the past) → 400
Facility exists and is active          → 404 otherwise
findOverlappingReservation()           → 409 "already booked"
prisma.reservation.create()
   ↳ PostgreSQL EXCLUDE constraint     → error 23P01 → same 409
   ↓
201 Created → BookingPanel reloads the day's booked times
```

## Design decisions and tradeoffs

- **Sessions in the database, not JWT**: a session can be deleted at once
  (logout, deactivation). Cost: one database query per request.
- **Overlap rule in PostgreSQL**: the API check alone has a race condition
  (two requests at the same moment). The exclusion constraint closes it.
- **Soft delete** (CANCELLED reservations, archived announcements,
  deactivated users): history stays correct and foreign keys stay valid.
- **No auth library**: more code to write, but every step is visible and explainable.
