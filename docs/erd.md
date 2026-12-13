# KotiQ Entity Relationship Diagram

GitHub draws this diagram automatically (Mermaid).

```mermaid
erDiagram
    User ||--o{ Reservation : makes
    Facility ||--o{ Reservation : "is booked in"
    User ||--o{ Announcement : writes
    User ||--o{ Session : "has"

    User {
        Int id PK
        String name
        String email UK
        String passwordHash
        UserRole role
        String apartmentNumber
        Boolean isActive
        DateTime createdAt
    }
    Facility {
        Int id PK
        String name UK
        FacilityType type
        String description
        Boolean isActive
    }
    Reservation {
        Int id PK
        DateTime startTime
        DateTime endTime
        ReservationStatus status
        DateTime cancelledAt
        Int userId FK
        Int facilityId FK
    }
    Announcement {
        Int id PK
        String title
        String content
        Boolean isArchived
        Int authorId FK
        DateTime createdAt
    }
    Session {
        Int id PK
        String tokenHash UK
        DateTime expiresAt
        Int userId FK
    }
```

Relationships:
- One user has many reservations; one facility has many reservations.
- One admin user writes many announcements.
- One user has many sessions (one per browser where they are logged in).
