# KotiQ Development Roadmap

Status on 15 December 2026 (final hand-in).

## Phase 1 – Requirements and architecture — Done
- README, requirements, architecture, database design, API design

## Phase 2 – Environment setup — Done
- Node.js, Git, VS Code, PostgreSQL, GitHub

## Phase 3 – Project initialization — Done
- Next.js 16 project, Prisma 7, PostgreSQL database `kotiq_dev`
- Migrations: tables, reservation rules (exclusion constraint), sessions
- Seed: 4 facilities and 1 admin user

## Phase 4 – Authentication — Done
- Login with bcrypt, database sessions, logout, current user
- Authorization helpers `requireUser` / `requireAdmin` (401 / 403)

## Phase 5 – Facilities — Done
- Facility list on the home page, booking page per facility with booked times

## Phase 6 – Reservations — Done
- Create, list and cancel reservations
- Overlap prevention in the API and in PostgreSQL
- Admin view of all upcoming reservations

## Phase 7 – Announcements — Done
- Residents read current announcements (home page shows the latest 3)
- Admin publishes and archives announcements

## Phase 8 – Resident accounts — Done (added during the project)
- Admin creates residents, deactivates and reactivates them

## Phase 9 – Deployment — Not done
- Postponed: the course hand-in is the repository. The app runs locally.
- Plan: hosted PostgreSQL, Vercel, environment variables, `prisma migrate deploy`, seed the admin.

## Postponed on purpose (future work)
- Deployment (see above)
- Residents changing their own password
- Editing announcements (archive is supported)
- Managing facilities from the admin UI
- Opening hours and booking limits per resident
- Multi-building support
- Automated tests
