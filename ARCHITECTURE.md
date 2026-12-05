# ARCHITECTURE.md — Nedal Elabid OS

Status: **Phase 00 (design)**. This describes the target architecture and what
already exists in the repository. Phase 01 implements it.

## 1. Shape: modular monolith

One Next.js application + one Supabase project (Postgres, Auth, Storage) per
environment. No microservices, no separate API server, no queue service.
Background work uses Postgres itself (`pg_cron`) and idempotent SQL functions.

```mermaid
flowchart LR
  subgraph Browser["Browser / PWA (owner & team)"]
    UI[React Server Components + small client islands]
  end
  subgraph Next["Next.js 16 app (Vercel or Node host)"]
    PX[proxy.ts<br/>optimistic session redirect only]
    RSC[Server Components<br/>read with user's JWT]
    SA[Server Actions<br/>Zod-validated mutations]
    API[/api/v1 Route Handlers<br/>Phase 04: assistant API/]
  end
  subgraph SB["Supabase project (per environment)"]
    AUTH[Auth<br/>email+password, MFA for owner,<br/>signups disabled]
    PG[(Postgres 15+<br/>RLS on every table<br/>SECURITY DEFINER workflow RPCs)]
    ST[Storage<br/>private bucket task-files<br/>signed URLs]
    CRON[pg_cron<br/>run_task_alerts every 15 min]
  end
  UI --> PX --> RSC
  UI --> SA
  RSC -->|anon key + user JWT| PG
  SA -->|anon key + user JWT| PG
  SA -->|service_role, server only:<br/>invites, signed URLs| AUTH
  SA --> ST
  CRON --> PG
  API -->|scoped API keys, Phase 04| PG
```

### Why these choices

| Decision | Reason |
|---|---|
| Next.js 16 (App Router), TypeScript, React 19, Tailwind 4 | As recommended by the master prompt; current stable versions at time of writing; server components keep data access on the server. The reference site uses the same stack, so tokens port 1:1. |
| Supabase (Postgres + Auth + Storage) | As recommended; gives RLS, auth with MFA, private storage with signed URLs and `pg_cron`, managed backups. |
| **Authorization in the database (RLS + RPCs)** | The master prompt requires permissions enforced at backend/database level and tested via direct API calls. With RLS, even a bug in a page or a direct PostgREST call cannot leak rows. |
| Members change task state **only through RPCs** | `start_task`, `submit_task`, `review_task`, `block_task`, `request_due_date_change`… check actor + transition atomically. Members have no UPDATE policy on `tasks`, so they cannot change deadline, assignee or status by any other path. |
| Sensitive data in **separate owner-only tables** | Row-level security is per row, not per column. Money, contacts and private profile data live in tables members cannot select at all (`client_contacts`, `profile_private`, Phase 03 finance tables). |
| Overdue computed, not stored | `task_is_overdue(status, due_at, now)` in SQL and `isOverdue()` in TS, same rule, both unit-tested. No drift, no cron needed to flip a flag. |
| Self-hosted fonts | No Google Fonts calls at runtime (privacy, reliability, works offline for PWA). |

## 2. Repository layout

```
nedal-os/
├─ src/
│  ├─ app/                     Next.js routes
│  │  ├─ layout.tsx            lang=ar dir=rtl, fonts, noindex metadata
│  │  ├─ favicon.ico, icon.png, apple-icon.png   ORIGINAL brand icon (+ derived sizes)
│  │  ├─ manifest.ts, robots.ts
│  │  ├─ page.tsx              Phase 00 placeholder
│  │  └─ mockups/              Phase 00 design mockups (404 in production)
│  ├─ components/ui            Brand, Button, Badges, Card, MockBanner
│  ├─ components/shell         OwnerShell, TeamShell
│  ├─ lib/domain/task.ts       statuses, transitions, overdue rule (+ tests)
│  ├─ lib/time/riyadh.ts       Asia/Riyadh formatting, greeting (+ tests)
│  ├─ lib/mock/demo.ts         DEMO data for mockups only
│  └─ proxy.ts                 blocks /mockups in production
├─ supabase/
│  ├─ migrations/              SQL migrations (core schema, storage)
│  └─ tests/                   local Postgres harness + RLS/workflow tests
├─ scripts/check-mockups.mjs   Playwright responsive check + screenshots
└─ *.md                        project documentation
```

Phase 01 adds (planned):

```
src/app/(auth)/login, invite/[token], reset-password
src/app/(owner)/overview, approvals, clients, tasks, team, settings
src/app/(team)/my-day, my-tasks, calendar, notifications, performance, account
src/server/                    server-only: supabase clients, actions, queries
src/lib/validation/            Zod schemas shared by forms and actions
e2e/                           Playwright end-to-end tests (acceptance criteria)
```

## 3. Request & data flow

1. **Read**: Server Component creates a Supabase client bound to the user's
   session cookie (`@supabase/ssr`), queries views such as `task_board` /
   `approval_queue`. RLS filters rows. Nothing is fetched client-side with
   elevated keys.
2. **Write**: form → Server Action → Zod validation (Arabic messages) → Supabase
   RPC or insert with the **user's** JWT → RLS/trigger checks → `revalidatePath`.
   Forms keep entered text on validation error (master prompt §29).
3. **Privileged operations** (service role, server only, never shipped to the browser):
   creating invited users, generating signed file URLs (after the RLS read
   succeeded), the demo seed in dev/staging.
4. **Scheduled**: `pg_cron` → `public.run_task_alerts()` every 15 minutes;
   dedupe keys make it safe to run twice. Renewal alerts (Phase 03) follow the
   same pattern.
5. **Audit**: triggers + RPCs write `activity_logs` (append-only; UPDATE/DELETE
   raise an exception for everyone).

## 4. Environments

| Env | Supabase project | App | Data |
|---|---|---|---|
| Development | local (`supabase start`) or dev project | `next dev` | DEMO seed allowed, test accounts allowed |
| Staging | separate project | preview deployment | DEMO seed allowed, no real client data |
| Production | separate project | `os.nedalmarketing.com` (only after owner approval) | No demo team account, no default passwords, owner MFA required |

Secrets only in environment variables (see `.env.example`); `SUPABASE_SERVICE_ROLE_KEY`
is read only by modules under `src/server/` marked `import "server-only"`.

## 5. Timezone & money

- DB stores `timestamptz` (UTC). UI renders with `Asia/Riyadh`. Date-only fields (`renewal_date`) are `date`.
- Money (Phase 03): `numeric(14,2)` in Postgres; in TypeScript, strings + a decimal library (e.g. `decimal.js`), never JS floats. Rounding: half-up to 2 decimals per line, totals summed from rounded lines; one shared function.

## 6. Assistant / API readiness (Phase 04)

Designed now so it doesn't need a rewrite later:
- All business rules live in SQL functions, so a future `/api/v1` and an MCP
  server call **the same RPCs** as the UI.
- `activity_logs.actor_type` already distinguishes `user | system | assistant`;
  `approvals` table already models "proposed by assistant → owner decides",
  with `subject_version` to invalidate stale approvals.
- Content from comments/files/client messages is treated as untrusted data,
  never as instructions (see API_SPEC.md §Assistant safety).

## 7. Risks

See REVIEW_REPORT.md §Risks and KNOWN_ISSUES.md.
