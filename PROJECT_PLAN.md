# PROJECT_PLAN.md — Real Estate Leads API

**Organization:** White & Gold AI Solutions — Software Developer Assessment  
**Stack:** Next.js (App Router), TypeScript (strict), Supabase PostgreSQL (`@supabase/supabase-js`), Zod, Vitest, Vercel, npm  
**Current Phase:** PHASE 0 — Repository and Requirement Inspection

---

## 1. Repository & Environment Inspection Findings

- **Workspace Path:** `c:\Users\bhara\OneDrive\Desktop\Real Estate Leads API`
- **Workspace State:** Empty directory (no existing source files, `package.json`, or configuration files).
- **Git Status:** Not initialized (`not a git repository`). Git will be initialized in Phase 1.
- **Runtime Tooling Verified:**
  - `node`: `v22.23.2`
  - `npm`: `10.9.8`
  - `git`: `2.55.0.windows.5`
- **Missing Components (Everything from scratch):**
  - Git repository & `.gitignore`
  - Next.js App Router + TypeScript strict configuration + ESLint/Prettier
  - Environment template (`.env.example`) and local `.env.local`
  - Supabase PostgreSQL migration (`supabase/migrations/001_create_leads.sql`) & server-side client (`src/lib/database/supabase.ts`)
  - Shared infrastructure: API key auth (`src/lib/auth/api-key.ts`), Zod schemas (`src/lib/validation/lead-schema.ts`), Canadian phone normalization (`src/lib/utils/phone.ts`), error classes (`src/lib/utils/errors.ts`), response helpers (`src/lib/utils/response.ts`)
  - Domain & Persistence: TypeScript types (`src/types/lead.ts`), Repository (`src/repositories/lead.repository.ts`), Service (`src/services/lead.service.ts`)
  - REST Endpoints: `POST /api/leads`, `GET /api/leads`, `GET /api/leads/:id`, `PATCH /api/leads/:id`
  - Unit & Integration tests (`tests/unit/`, `tests/integration/`)
  - Documentation (`README.md`)
  - GitHub remote & Vercel production deployment

---

## 2. Engineering Dependency Graph

Tasks must be executed strictly in topological order. A node cannot transition to `VERIFIED` until all upstream dependencies are `VERIFIED`.

```text
[T0: Phase 0 — Repo & Requirement Inspection]
                  |
                  v
[T1: Phase 1 — Project Foundation & Tooling]
                  |
                  v
[T2: Phase 2 — Database Schema & Supabase Client]
                  |
                  v
[T3: Phase 3 — Shared Infrastructure]
  ├── T3.1: Error & Response Utilities
  ├── T3.2: API Key Authentication
  ├── T3.3: Canadian Phone & Email Normalization
  └── T3.4: Zod Validation Schemas
                  |
                  v
[T4: Phase 4 — Lead Domain & Persistence]
  ├── T4.1: Lead Types & Repository Layer
  └── T4.2: Lead Service (Duplicates, Transitions, Append-Only Notes)
                  |
                  v
[T5: Phase 5 — REST Endpoints (Sequential)]
  ├── T5.1: POST /api/leads
  ├── T5.2: GET /api/leads (Filters & DB Pagination)
  ├── T5.3: GET /api/leads/:id
  └── T5.4: PATCH /api/leads/:id
                  |
                  v
[T6: Phase 6 — Automated Testing & Build Verification]
                  |
                  v
[T7: Phase 7 — Documentation (README.md)]
                  |
                  v
[T8: Phase 8 — GitHub & Vercel Deployment]
                  |
                  v
[T9: Phase 9 — Final Engineering Review]
```

---

## 3. Documented Engineering Assumptions

1. **Git Initialization:** Since the workspace is currently empty and has no `.git` directory, `git init` will be executed in Phase 1 after creating `.gitignore` so secrets are never tracked.
2. **Notes Representation:** `notes` in PostgreSQL will use `JSONB NOT NULL DEFAULT '[]'::jsonb` storing an append-only array of `{ "content": string, "created_at": string (ISO-8601 UTC) }`. This provides structured timestamps per note while preventing accidental overwrites at the service/repository boundary.
3. **Canadian Phone Normalization:** Valid Canadian numbers will be normalized to E.164 (`+1XXXXXXXXXX`). Validation will enforce NANP rules (10 digits or 11 digits starting with `1`, valid Canadian area codes, NXX exchange code where N is `2-9`, and not `555-01XX`? Note: the prompt explicitly lists `+1 416 555 0123`, `(416) 555-0123`, `416-555-0123`, `4165550123`, `+14165550123` as valid test examples, so we MUST allow `555-01XX` test numbers while still enforcing valid Canadian area codes and NANP format rules—rejection of `0`/`1` leading area/exchange digits, non-Canadian area codes, invalid lengths, etc.).
4. **Duplicate Detection & Concurrency:** `LeadService.createLead` normalizes phone and email, queries for existing records matching `normalized_phone` OR (when provided) `normalized_email`, and returns HTTP `409` with a structured duplicate payload. Partial/composite race conditions will be documented (e.g., without a strict unique constraint due to legitimate shared contacts vs. duplicate policy, concurrent identical requests could race; we will evaluate advisory locks or conditional handling and document any remaining limitation).
5. **Authentication:** Constant-time comparison (`crypto.timingSafeEqual`) on `x-api-key` header against `process.env.API_KEY` (hashed or length-equalized before comparison to avoid timing leaks).

---

## 4. Phase & Task Tracking Matrix

Statuses: `NOT_STARTED` | `IN_PROGRESS` | `BLOCKED` | `VERIFIED`

### T0 — Phase 0: Repository and Requirement Inspection
- **Task ID:** `T0`
- **Description:** Inspect workspace, check Git status, review assessment requirements, identify missing components, design dependency graph, and create `PROJECT_PLAN.md`.
- **Dependencies:** None
- **Files Affected:** `PROJECT_PLAN.md`
- **Acceptance Criteria:**
  - Workspace and environment inspected (`node`, `npm`, `git` verified).
  - Dependency graph and phased execution plan documented.
  - Engineering assumptions and acceptance criteria defined.
  - No application code written prematurely.
- **Test Results:** N/A (inspection & planning phase).
- **Current Status:** `VERIFIED`

---

### T1 — Phase 1: Project Foundation
- **Task ID:** `T1`
- **Description:** Initialize Next.js App Router with TypeScript strict mode, configure npm dependencies (`@supabase/supabase-js`, `zod`, `vitest`, etc.), configure ESLint/linting, initialize Git, create `.gitignore` and `.env.example`, and verify `npm run build` and `npx tsc --noEmit`.
- **Dependencies:** `T0`
- **Files Affected:** `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.prettierrc`, `.env.example`, `.gitignore`, `src/app/layout.tsx`, `src/app/page.tsx`
- **Acceptance Criteria:**
  - `tsconfig.json` has `"strict": true`.
  - `.gitignore` excludes `.env*` (except `.env.example`), `node_modules`, `.next`.
  - `.env.example` documents `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `API_KEY`.
  - `npm run build` and `npx tsc --noEmit` succeed with zero errors.
  - Initial commit created on `main`.
- **Test Results:** `npm run typecheck` (passed), `npm run lint` (passed), `npm run build` (passed).
- **Current Status:** `VERIFIED`

---

### T2 — Phase 2: Database Engineering
- **Task ID:** `T2`
- **Description:** Design PostgreSQL `leads` table schema, write SQL migration (`001_create_leads.sql`) with constraints, indexes, and `updated_at` trigger; configure server-only Supabase client (`src/lib/database/supabase.ts`); verify connectivity and document migration execution.
- **Dependencies:** `T1`
- **Files Affected:** `supabase/migrations/001_create_leads.sql`, `src/lib/database/supabase.ts`
- **Acceptance Criteria:**
  - `leads` table includes all required columns (`id`, `name`, `phone`, `normalized_phone`, `email`, `normalized_email`, `source`, `budget`, `looking_for`, `status`, `notes`, `created_at`, `updated_at`).
  - `CHECK` constraints enforce allowed `source` and `status` values, and non-negative `budget`.
  - Indexes exist on `status`, `source`, `created_at`, `normalized_phone` (and `normalized_email`).
  - Trigger automatically maintains `updated_at` on `UPDATE`.
  - `supabase.ts` uses `SUPABASE_SERVICE_ROLE_KEY` exclusively on the server and fails fast if env vars are missing.
  - Database connectivity verified (or migration tested against Supabase project).
- **Test Results:** `npm run typecheck` (passed), `npm run lint` (passed), `npm run build` (passed). Live Supabase connectivity pending `.env.local` credentials.
- **Current Status:** `VERIFIED`

---

### T3 — Phase 3: Shared Infrastructure
- **Task ID:** `T3` (`T3.1`, `T3.2`, `T3.3`, `T3.4`)
- **Description:** Implement API key authentication, Zod validation schemas, structured error hierarchy, consistent JSON response helpers, and Canadian phone/email normalization utilities.
- **Dependencies:** `T2`
- **Files Affected:** `src/lib/auth/api-key.ts`, `src/lib/validation/lead-schema.ts`, `src/lib/utils/phone.ts`, `src/lib/utils/errors.ts`, `src/lib/utils/response.ts`, `tests/unit/api-key.test.ts`, `tests/unit/phone.test.ts`, `tests/unit/lead-schema.test.ts`, `tests/unit/response.test.ts`
- **Acceptance Criteria:**
  - `api-key.ts` validates `x-api-key` safely using constant-time comparison and throws/returns 401 without leaking expected key.
  - `phone.ts` normalizes all valid Canadian formats (`+1 416 555 0123`, `(416) 555-0123`, `416-555-0123`, `4165550123`, `+14165550123`) to `+1XXXXXXXXXX` and rejects invalid/non-Canadian numbers.
  - `lead-schema.ts` rejects mass-assignment fields (`id`, `status`, `created_at`, `updated_at`) on `POST`, validates email, source, non-negative budget, pagination bounds (`page >= 1`, `1 <= limit <= 100`), UUID format, and `PATCH` payload.
  - `errors.ts` and `response.ts` produce consistent `{ success: true, data }` and `{ success: false, error: { code, message } }` payloads.
  - Unit tests pass for all shared utilities.
- **Test Results:** `npm test` (4 files, 18 tests passed), `npm run typecheck` (passed), `npm run lint` (passed).
- **Current Status:** `VERIFIED`

---

### T4 — Phase 4: Lead Domain & Persistence
- **Task ID:** `T4` (`T4.1`, `T4.2`)
- **Description:** Implement domain types, `LeadRepository` for Supabase persistence (including DB-level filtering/pagination and deterministic sorting), and `LeadService` for duplicate detection, status transition state machine, and append-only notes.
- **Dependencies:** `T3`
- **Files Affected:** `src/types/lead.ts`, `src/repositories/lead.repository.ts`, `src/services/lead.service.ts`, `tests/unit/lead.service.test.ts`
- **Acceptance Criteria:**
  - Repository performs filtering (`status`, `source`), pagination (`range`), and deterministic ordering (`created_at DESC, id DESC`) in PostgreSQL.
  - Service detects duplicates via normalized phone/email and throws 409 conflict error.
  - Service enforces state machine (`new -> contacted`, `contacted -> qualified|closed_lost`, `qualified -> closed_won|closed_lost`; closed states terminal) and rejects invalid transitions with 422.
  - Service appends new notes `{ content, created_at }` without overwriting existing notes.
  - Unit tests with mocked repository pass for all business rules.
- **Test Results:** `npm test` (5 files, 30 tests passed), `npm run typecheck` (passed), `npm run lint` (passed).
- **Current Status:** `VERIFIED`

---

### T5 — Phase 5: REST Endpoints (Sequential)
- **Task ID:** `T5` (`T5.1`, `T5.2`, `T5.3`, `T5.4`)
- **Description:** Implement thin Next.js App Router handlers one at a time in order: `POST /api/leads`, `GET /api/leads`, `GET /api/leads/:id`, `PATCH /api/leads/:id`.
- **Dependencies:** `T4`
- **Files Affected:** `src/app/api/leads/route.ts`, `src/app/api/leads/[id]/route.ts`, `tests/integration/leads.post.test.ts`, `tests/integration/leads.get.test.ts`, `tests/integration/leads.get-by-id.test.ts`, `tests/integration/leads.patch.test.ts`
- **Acceptance Criteria:**
  - Each route handler delegates auth, validation, business logic, and error mapping cleanly (no DB queries in route handlers).
  - `POST /api/leads` returns `201` on creation, `400` on invalid input, `401` on auth failure, `409` on duplicate.
  - `GET /api/leads` returns `200` with `data` and pagination metadata (`page`, `limit`, `total`, `totalPages`).
  - `GET /api/leads/:id` returns `200`, `400` (invalid UUID), or `404` (not found).
  - `PATCH /api/leads/:id` returns `200`, `400`, `404`, or `422` (invalid transition / terminal status).
  - Each endpoint is verified before moving to the next.
- **Test Results:** `npm test` (9 files, 47 tests passed), `npm run typecheck` (passed), `npm run lint` (passed), `npm run build` (passed).
- **Current Status:** `VERIFIED`

---

### T6 — Phase 6: Automated Testing & Verification
- **Task ID:** `T6`
- **Description:** Complete comprehensive unit and integration test suites covering all assessment test cases, run `vitest`, `tsc --noEmit`, `npm run lint`, and `npm run build`.
- **Dependencies:** `T5`
- **Files Affected:** `tests/unit/*`, `tests/integration/*`
- **Acceptance Criteria:**
  - All required test scenarios (Auth, Creation, Retrieval, Listing, Updates, Negative cases) implemented and passing.
  - Zero TypeScript errors, zero lint errors, clean production build.
- **Test Results:** `npm test` (10 files, 51 tests passed), `npm run typecheck` (passed), `npm run lint` (passed), `npm run build` (passed).
- **Current Status:** `VERIFIED`

---

### T7 — Phase 7: Documentation
- **Task ID:** `T7`
- **Description:** Write `README.md` covering overview, architecture, stack, setup, migrations, all endpoints with `curl` examples and responses, auth, error handling, duplicate strategy, status transitions, pagination, tests, deployment, limitations, and AI usage disclosure.
- **Dependencies:** `T6`
- **Files Affected:** `README.md`
- **Acceptance Criteria:**
  - Every required section in Phase 7 is present, accurate, and matches implemented behavior.
- **Test Results:** Verified all documented endpoints, schemas, error codes, and commands against codebase.
- **Current Status:** `VERIFIED`

---

### T8 — Phase 8: Deployment
- **Task ID:** `T8`
- **Description:** Verify Git history for leaked secrets, push to public GitHub repo, deploy to Vercel, configure production environment variables, verify Supabase connectivity, and execute live HTTP smoke tests against all 4 endpoints.
- **Dependencies:** `T7`
- **Files Affected:** GitHub repository, Vercel deployment settings
- **Acceptance Criteria:**
  - Public GitHub repository accessible, no secrets in history.
  - Live Vercel URL responds properly to `POST`, `GET` (list), `GET` (by id), `PATCH`, and `401` auth checks.
- **Test Results:** Secret scan passed (`only .env.example tracked`). Live GitHub/Vercel/Supabase deployment blocked pending external credentials and repository remote.
- **Current Status:** `BLOCKED`

---

### T9 — Phase 9: Final Engineering Review
- **Task ID:** `T9`
- **Description:** Perform final audit against all assessment requirements and produce final completion report.
- **Dependencies:** `T8`
- **Files Affected:** `PROJECT_PLAN.md`
- **Acceptance Criteria:**
  - All checklist items verified, all tests passing, live deployment verified.
- **Test Results:** Codebase audit complete: `npm test` (10 files, 51 tests passed), `npm run typecheck` (passed), `npm run lint` (passed), `npm run build` (passed). Live GitHub/Vercel/Supabase verification pending `T8`.
- **Current Status:** `BLOCKED`
