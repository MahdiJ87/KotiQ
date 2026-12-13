# KotiQ Database Design

PostgreSQL database, managed with Prisma ORM 7. The schema is in
`prisma/schema.prisma`, the history of changes in `prisma/migrations/`.
All timestamps are stored as `timestamptz` (an exact moment, independent of
time zone); the app shows them in Europe/Helsinki time.

## Tables

### User
A resident or an administrator.

| Field | Type | Notes |
|-------|------|-------|
| id | Int, PK | auto-increment |
| name | String | |
| email | String, unique | always stored lowercase |
| passwordHash | String | bcrypt hash, cost 12; the password itself is never stored |
| role | enum RESIDENT / ADMIN | default RESIDENT |
| apartmentNumber | String? | e.g. "A 12" |
| isActive | Boolean | false = deactivated, cannot log in |
| createdAt, updatedAt | timestamptz | |

### Facility
| Field | Type | Notes |
|-------|------|-------|
| id | Int, PK | |
| name | String, unique | Sauna, Laundry Room, Drying Room, Gathering Room |
| type | enum FacilityType | SAUNA, LAUNDRY_ROOM, DRYING_ROOM, GATHERING_ROOM |
| description | String? | |
| isActive | Boolean | |

### Reservation
| Field | Type | Notes |
|-------|------|-------|
| id | Int, PK | |
| startTime, endTime | timestamptz | |
| status | enum ACTIVE / CANCELLED | cancelled rows are kept as history |
| cancelledAt | timestamptz? | |
| userId | FK → User | onDelete Restrict |
| facilityId | FK → Facility | onDelete Restrict |

Indexes: `(facilityId, startTime)` for availability queries, `(userId)` for "my reservations".

Rules enforced by PostgreSQL (migration `reservation_rules`):
- `CHECK (endTime > startTime)`
- `EXCLUDE USING gist (facilityId WITH =, tstzrange(startTime, endTime, '[)') WITH &&) WHERE (status = 'ACTIVE')`
  → two ACTIVE reservations of the same facility can never overlap.
  `'[)'` means the end moment is not included, so 18:00–19:00 and 19:00–20:00 are allowed.
  Needs the `btree_gist` extension.

### Announcement
| Field | Type | Notes |
|-------|------|-------|
| id | Int, PK | |
| title | String | max 120 characters (checked in the API) |
| content | String | max 5000 characters (checked in the API) |
| isArchived | Boolean | archived = hidden from residents |
| authorId | FK → User | always the logged-in admin |

Index: `(isArchived, createdAt)` for "current announcements, newest first".

### Session
| Field | Type | Notes |
|-------|------|-------|
| id | Int, PK | |
| tokenHash | String, unique | SHA-256 of the cookie token |
| expiresAt | timestamptz | 7 days after login |
| userId | FK → User | onDelete Cascade |

## Business rules

- A reservation belongs to one user and one facility.
- Overlapping active reservations of the same facility are impossible.
- Only administrators create resident accounts and announcements.
- Users are never deleted, only deactivated. Deactivating deletes their
  sessions and cancels their upcoming reservations in one transaction.
