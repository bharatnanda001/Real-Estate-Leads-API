# Real Estate Leads API

A production-minded REST API for centralizing, validating, deduplicating, and managing real estate leads from multiple channels (`website`, `instagram`, `facebook`, `phone`, `referral`). Built for the **White & Gold AI Solutions — Software Developer Assessment**.

---

## Architecture

The application follows a layered architecture with thin Next.js App Router handlers:

```text
HTTP Request
    │
    ▼
Authentication (src/lib/auth/api-key.ts)
    │
    ▼
Request Validation (src/lib/validation/lead-schema.ts)
    │
    ▼
Service Layer (src/services/lead.service.ts)
    │
    ▼
Repository Layer (src/repositories/lead.repository.ts)
    │
    ▼
Supabase PostgreSQL (supabase/migrations/001_create_leads.sql)
    │
    ▼
Response Mapping (src/lib/utils/response.ts)
    │
    ▼
HTTP Response
```

- **Route Handlers (`src/app/api/leads/**`)**: Handle HTTP parsing, authentication, Zod validation, and response formatting only. No database queries or business logic live here.
- **Service Layer (`src/services/lead.service.ts`)**: Enforces Canadian phone normalization, email normalization, duplicate detection, status transition rules, and append-only note history.
- **Repository Layer (`src/repositories/lead.repository.ts`)**: Encapsulates all Supabase PostgreSQL queries, filtering, and DB-level pagination.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript (strict mode)
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js`)
- **Validation:** Zod v4
- **Testing:** Vitest
- **Deployment:** Vercel

---

## Environment Configuration

Copy `.env.example` to `.env.local` and populate all required server-side variables:

```bash
cp .env.example .env.local
```

| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` key (server-side only, never exposed to clients) |
| `API_KEY` | Secret API key required in the `x-api-key` request header |

---

## Local Setup

```bash
npm install
npm run dev
```

The API will be available at `http://localhost:3000/api/leads`.

---

## Database Migration

Apply [supabase/migrations/001_create_leads.sql](supabase/migrations/001_create_leads.sql) to your Supabase PostgreSQL database:

1. Open your Supabase Dashboard → **SQL Editor**.
2. Paste the contents of `supabase/migrations/001_create_leads.sql` and run it.
3. Alternatively, using the Supabase CLI:
   ```bash
   supabase db push
   ```

The migration creates:
- `public.leads` table with `CHECK` constraints for `source`, `status`, `budget >= 0`, and E.164 `normalized_phone` format.
- Indexes on `status`, `source`, `(created_at DESC, id DESC)`, `normalized_phone`, and `normalized_email` (partial index).
- `BEFORE UPDATE` trigger (`trg_leads_set_updated_at`) to automatically maintain `updated_at`.
- Row Level Security enabled with no public/anon policies (only `service_role` can access the table).

---

## Authentication

Every endpoint requires the `x-api-key` header:

```text
x-api-key: YOUR_API_KEY
```

Credentials are compared using SHA-256 digests and `crypto.timingSafeEqual`. Missing or invalid keys return `401 Unauthorized`.

---

## API Endpoints

### 1. Create a Lead — `POST /api/leads`

Creates a new lead with status initialized to `new`. Mass-assignment fields (`id`, `status`, `created_at`, `updated_at`) are rejected with `400`.

**Request:**
```bash
curl -X POST http://localhost:3000/api/leads \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "name": "Jane Doe",
    "phone": "(416) 555-0123",
    "email": "jane@example.com",
    "source": "website",
    "budget": 850000,
    "looking_for": "2-bedroom condo in downtown Toronto"
  }'
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Jane Doe",
    "phone": "(416) 555-0123",
    "normalized_phone": "+14165550123",
    "email": "jane@example.com",
    "normalized_email": "jane@example.com",
    "source": "website",
    "budget": 850000,
    "looking_for": "2-bedroom condo in downtown Toronto",
    "status": "new",
    "notes": [],
    "created_at": "2026-11-30T18:00:00.000Z",
    "updated_at": "2026-11-30T18:00:00.000Z"
  }
}
```

### 2. List Leads — `GET /api/leads`

Lists leads with optional `status` and `source` filters and database-level pagination.

**Query Parameters:**
- `status` (optional): `new | contacted | qualified | closed_won | closed_lost`
- `source` (optional): `website | instagram | facebook | phone | referral`
- `page` (optional, default `1`, min `1`)
- `limit` (optional, default `20`, min `1`, max `100`)

**Request:**
```bash
curl "http://localhost:3000/api/leads?status=new&source=website&page=1&limit=20" \
  -H "x-api-key: YOUR_API_KEY"
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Jane Doe",
      "phone": "(416) 555-0123",
      "normalized_phone": "+14165550123",
      "email": "jane@example.com",
      "normalized_email": "jane@example.com",
      "source": "website",
      "budget": 850000,
      "looking_for": "2-bedroom condo in downtown Toronto",
      "status": "new",
      "notes": [],
      "created_at": "2026-11-30T18:00:00.000Z",
      "updated_at": "2026-11-30T18:00:00.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

### 3. Retrieve a Lead — `GET /api/leads/:id`

**Request:**
```bash
curl "http://localhost:3000/api/leads/550e8400-e29b-41d4-a716-446655440000" \
  -H "x-api-key: YOUR_API_KEY"
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Jane Doe",
    "status": "new",
    "notes": []
  }
}
```

### 4. Update Status and Append Notes — `PATCH /api/leads/:id`

At least one of `status` or `note` must be provided.

**Request:**
```bash
curl -X PATCH "http://localhost:3000/api/leads/550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "status": "contacted",
    "note": "Spoke with client; scheduled condo viewing for Friday."
  }'
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "contacted",
    "notes": [
      {
        "content": "Spoke with client; scheduled condo viewing for Friday.",
        "created_at": "2026-11-30T18:05:00.000Z"
      }
    ]
  }
}
```

---

## Error Handling

All errors return a consistent JSON envelope without exposing stack traces or database internals:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data"
  }
}
```

| Status | Error Code | Meaning |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Invalid JSON, UUID, query params, or schema validation failure |
| `401` | `UNAUTHORIZED` | Missing or invalid `x-api-key` |
| `404` | `NOT_FOUND` | Lead ID does not exist |
| `409` | `DUPLICATE_LEAD` | Existing lead matches normalized phone or email |
| `422` | `INVALID_STATUS_TRANSITION` | Disallowed status transition or terminal lead status |
| `500` | `INTERNAL_ERROR` | Unexpected server or database error |

---

## Business Rules

### Canadian Phone Normalization & Duplicate Strategy
- Valid Canadian phone numbers (`+1 416 555 0123`, `(416) 555-0123`, `416-555-0123`, `4165550123`, `+14165550123`) are validated against assigned Canadian area codes and NANP exchange rules, then normalized to E.164 (`+1XXXXXXXXXX`).
- Emails (if provided) are trimmed and lowercased into `normalized_email`.
- Before creating a lead, `LeadService` queries `normalized_phone` and `normalized_email`. Matches return HTTP `409` with `existingLeadId` and `matchedOn` details.

### Status Transition Rules
Allowed transitions enforced in `LeadService`:

```text
new ──► contacted ──► qualified ──► closed_won
                  │             └──► closed_lost
                  └────────────────► closed_lost
```

`closed_won` and `closed_lost` are terminal statuses. Attempting any transition from a closed lead or skipping states returns HTTP `422`.

### Pagination Strategy
- Filtering (`status`, `source`) and pagination (`range(from, to)`) execute directly in PostgreSQL.
- Results are deterministically ordered by `created_at DESC, id DESC`, backed by `idx_leads_created_at_id`.

---

## Test & Verification Commands

```bash
npm test         # Run Vitest unit & integration tests
npm run typecheck # Run TypeScript strict type checking
npm run lint      # Run ESLint
npm run build     # Build Next.js production bundle
```

---

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the repository in **Vercel**.
3. Configure environment variables in Vercel Project Settings:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `API_KEY`
4. Deploy and verify `POST`, `GET`, and `PATCH` requests against the live Vercel URL.

---

## Known Limitations

- **Concurrent Duplicate Race Condition:** Because `normalized_phone` and `normalized_email` intentionally do not have a hard `UNIQUE` constraint (to preserve flexibility for legitimate shared contact details), two simultaneous `POST /api/leads` requests with identical contact info could both pass `findDuplicate` before either commits. A PostgreSQL advisory lock or partial unique index can be added if strict uniqueness is desired.
- **Concurrent Note Appends:** `PATCH /api/leads/:id` performs a read-modify-write on the `notes` JSONB array; simultaneous note updates to the same lead should be guarded with optimistic locking (`updated_at` check) or a `jsonb ||` atomic append in a future iteration.

---

## AI Usage Disclosure

AI coding assistance (Antigravity / Gemini) was used to help scaffold files, draft tests, and generate documentation. All architectural decisions, SQL migrations, validation rules, error handling, and test cases were reviewed and verified via automated checks (`vitest`, `tsc --noEmit`, `eslint`, and `next build`).
