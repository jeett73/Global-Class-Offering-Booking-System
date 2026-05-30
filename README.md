# Global Class Offering Booking Service

Backend Engineering Assignment implementation for a global live-learning platform. Teachers create course offerings and sessions in their own timezone; parents view and book entire offerings in their local timezone.

## Tech Stack

- Node.js 20+ with TypeScript
- Express for HTTP APIs
- PostgreSQL for persistence and concurrency guarantees
- Luxon for IANA timezone conversion
- Zod for request validation
- Swagger UI from `openapi.yaml`
- Docker Compose for local PostgreSQL and API startup

## Architecture

The app is intentionally small but layered:

- `src/routes` contains teacher and parent API handlers.
- `src/repositories.ts` contains shared database reads.
- `src/time.ts` owns timezone conversion.
- `migrations` contains PostgreSQL schema and seed data.
- Booking consistency is enforced by PostgreSQL, not only by application checks.

Offerings are booked as a whole. When a booking is created, every upcoming session for the offering is copied into `booking_sessions` as locked time ranges for that parent.

## Database Design

Core tables:

- `teachers`: teacher profile and IANA timezone.
- `parents`: parent profile and IANA timezone.
- `courses`: class/course catalog.
- `offerings`: schedulable sections for a course.
- `sessions`: actual meeting intervals stored as UTC `timestamptz`, plus teacher-local metadata.
- `bookings`: parent to offering booking record.
- `booking_sessions`: locked session intervals for a parent.

The key constraint:

```sql
CONSTRAINT booking_sessions_no_parent_overlap EXCLUDE USING gist (
  parent_id WITH =,
  tstzrange(starts_at, ends_at, '[)') WITH &&
)
```

This prevents any two locked sessions for the same parent from overlapping, even under concurrent requests.

## Concurrency Handling

Booking runs inside a database transaction.

- The offering row is selected `FOR UPDATE` before capacity is checked.
- Existing booking count is checked while the offering lock is held.
- Booking rows are inserted.
- Session locks are inserted into `booking_sessions`.
- PostgreSQL's exclusion constraint atomically rejects parent time overlaps.
- `UNIQUE (parent_id, offering_id)` rejects duplicate bookings.

This covers multiple parents booking the same offering and the same parent sending overlapping booking requests simultaneously.

## Timezone Handling

Teachers submit session times as local wall-clock ISO strings, for example:

```json
{
  "localStart": "2026-06-06T18:00:00",
  "localEnd": "2026-06-06T19:00:00",
  "timezone": "Asia/Kolkata"
}
```

The service validates the IANA timezone, converts times to UTC for storage and conflict checks, and returns parent-facing `localStart`/`localEnd` in the parent timezone.

## Setup

```bash
npm install
cp .env.example .env
docker compose up -d postgres
npm run migrate
npm run dev
```

API docs are available at:

```text
http://localhost:3000/docs
```

Health check:

```bash
curl http://localhost:3000/health
```

## Docker

Run the API and database together:

```bash
docker compose up --build
```

## Seed IDs

The seed migration creates demo records:

- Teacher: `11111111-1111-1111-1111-111111111111`, timezone `Asia/Kolkata`
- Teacher: `22222222-2222-2222-2222-222222222222`, timezone `America/New_York`
- Parent: `aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa`, timezone `America/Los_Angeles`
- Parent: `bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb`, timezone `Europe/London`
- Course: `33333333-3333-3333-3333-333333333333`, Minecraft Coding
- Course: `44444444-4444-4444-4444-444444444444`, Roblox Game Design

## API Examples

## Thunder Client Collection

Import these files into Thunder Client:

- `thunder-client/thunder-collection_Global-Class-Booking.json`
- `thunder-client/thunder-environment_Local.json`

Select the `Local` environment. Suggested test flow:

1. Run `Health Check`.
2. Run `Create Offering - Saturday Batch`.
3. Copy `offering.id` from the response into the `offeringId` environment variable.
4. Run `Add Session 1`, `Add Session 2`, and `Add Session 3`.
5. Run `Get Available Offerings - Parent Timezone`.
6. Run `Book Offering`.
7. Run `Get Parent Bookings`.
8. For conflict testing, create the conflict offering, copy its ID into `conflictOfferingId`, add the overlapping session, then run `Book Overlapping Offering - Expect 409`.

## Postman Collection

Import these files into Postman:

- `postman/Global-Class-Booking.postman_collection.json`
- `postman/Local.postman_environment.json`

Select the `Local - Global Class Booking` environment. The create-offering requests automatically save `offeringId` and `conflictOfferingId` into the environment, so the main flow is:

1. `Health / Health Check`
2. `Teacher APIs / Create Offering - Saturday Batch`
3. `Teacher APIs / Add Session 1`
4. `Teacher APIs / Add Session 2`
5. `Teacher APIs / Add Session 3`
6. `Parent APIs / Get Available Offerings - Parent Timezone`
7. `Parent APIs / Book Offering`
8. `Parent APIs / Get Parent Bookings`
9. Conflict demo requests in order, where the final booking should return `409`.

## API Examples

Create offering:

```bash
curl -X POST http://localhost:3000/api/teacher/offerings \
  -H "Content-Type: application/json" \
  -d '{"courseId":"33333333-3333-3333-3333-333333333333","teacherId":"11111111-1111-1111-1111-111111111111","title":"Saturday Batch","capacity":20}'
```

Add a session:

```bash
curl -X POST http://localhost:3000/api/teacher/offerings/{offeringId}/sessions \
  -H "Content-Type: application/json" \
  -d '{"teacherId":"11111111-1111-1111-1111-111111111111","localStart":"2026-06-06T18:00:00","localEnd":"2026-06-06T19:00:00"}'
```

View available offerings as a parent:

```bash
curl "http://localhost:3000/api/parent/offerings?parentId=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
```

Book an offering:

```bash
curl -X POST http://localhost:3000/api/parent/bookings \
  -H "Content-Type: application/json" \
  -d '{"parentId":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","offeringId":"{offeringId}"}'
```

## Assumptions

- Parents book upcoming sessions only.
- Cancel/reschedule flows are out of scope for this assignment.
- Capacity is per offering.
- The service stores authoritative conflict intervals in UTC.
- Timezones are IANA names such as `Asia/Kolkata`, not fixed offsets.

## Tests

```bash
npm test
```

The included test covers timezone conversion behavior. Full integration testing can be added with Testcontainers or a Docker-backed PostgreSQL test database.
