# KotiQ API Reference

All endpoints are under `/api`, send and receive JSON, and use the session
cookie `kotiq_session` (set by login). Errors always look like
`{ "error": "message" }`.

Status codes used:

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Invalid input |
| 401 | Not logged in |
| 403 | Logged in, but not allowed (e.g. not an admin) |
| 404 | Not found |
| 409 | Conflict (time already booked, email already used) |

---

## Authentication

### POST /api/auth/login
Body: `{ "email": "aino@example.com", "password": "..." }`
200: `{ "user": { "id", "name", "email", "role", "apartmentNumber" } }` and sets the cookie.
401: `"Invalid email or password."` (the same message for every failure).

### POST /api/auth/logout
Deletes the session and the cookie. Always 200 `{ "ok": true }`.

### GET /api/auth/me
200: `{ "user": { ... } }` · 401 if not logged in.

---

## Reservations (logged-in users)

### GET /api/reservations
The current user's upcoming active reservations, with facility `{ id, name }`.

### POST /api/reservations
Body: `{ "facilityId": 1, "startTime": "2026-12-20T16:00:00.000Z", "endTime": "2026-12-20T17:00:00.000Z" }`
201: `{ "reservation": { ... } }`
400: invalid input, end not after start, or start in the past · 404: facility not found
409: `"This time is already booked. Please choose another time."`

### POST /api/reservations/:id/cancel
Own reservation, or any reservation for an admin. Sets status `CANCELLED`.
Calling it again is harmless (idempotent). 403 for someone else's reservation.

### GET /api/facilities/:id/reservations?from=ISO&to=ISO
Booked times of one facility (range max 31 days):
`{ "reservations": [ { "id", "startTime", "endTime", "isMine" } ] }`.
Other residents' names are never returned.

---

## Announcements

### GET /api/announcements (logged-in users)
Current (not archived) announcements, newest first:
`{ "announcements": [ { "id", "title", "content", "createdAt", "author": { "name" } } ] }`

### POST /api/announcements (admin)
Body: `{ "title": "Sauna maintenance", "content": "Closed on Friday." }`
Title 1–120 characters, content 1–5000. The author is always the logged-in admin.
201: `{ "announcement": { ... } }`

### POST /api/announcements/:id/archive (admin)
Hides the announcement from residents. Idempotent. 404 if it does not exist.

---

## Admin: residents

### GET /api/admin/residents (admin)
`{ "residents": [ { "id", "name", "email", "apartmentNumber", "isActive", "createdAt" } ] }`

### POST /api/admin/residents (admin)
Body: `{ "name": "Aino Virtanen", "email": "aino@example.com", "apartmentNumber": "A 12", "password": "first-password" }`
Email is lowercased; password 8–72 bytes, stored as a bcrypt hash (cost 12).
201: `{ "resident": { ... } }` · 409: `"A user with this email already exists."`

### POST /api/admin/residents/:id/status (admin)
Body: `{ "isActive": false }` or `{ "isActive": true }`.
Deactivating also logs the resident out and cancels their upcoming reservations:
`{ "resident": { ... }, "cancelledReservations": 2 }`. Admin accounts cannot be changed here (404).
