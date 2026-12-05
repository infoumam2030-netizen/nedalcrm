# TEST_PLAN.md — Nedal Elabid OS

Principle: a phase is done when its behaviour is **tested**, not when screens look right.
No test result is reported unless it was actually run (see REVIEW_REPORT.md).

## 1. Test layers

| Layer | Tool | What | Command | Status |
|---|---|---|---|---|
| Unit | Vitest | domain rules: overdue, transitions, Riyadh time, (Phase 03) money/VAT rounding | `npm test` | **14 passing** |
| Database / RLS | psql on PostgreSQL 16 + Supabase stub | policies as real `authenticated`/`anon` roles, RPC workflow, constraints, idempotency, FK indexes, RLS coverage | `npm run db:test` | **56 passing** |
| Database on real Supabase | Supabase CLI (`supabase db reset` + same SQL suite, or pgTAP) | same as above against real `auth`/`storage` schemas | `supabase test db` | Phase 01 |
| Type & lint | tsc, ESLint (next config) | | `npm run typecheck`, `npm run lint` | passing |
| Build | `next build` | | `npm run build` | passing |
| Responsive (mockups) | Playwright (pre-installed Chromium) | 8 screens × 360/390/430/768/1440: HTTP 200, no document overflow, no console errors, screenshots | `BASE_URL=… npm run check:mockups` | **40 passing** |
| End-to-end | Playwright test runner | all 25 acceptance criteria with real Supabase, at mobile + desktop | `npm run e2e -- --trace off` | Phase 01 |
| API-level permission | Playwright `request` / supabase-js with member token | direct PostgREST + RPC calls trying to escalate | part of E2E | Phase 01 |
| Backup restore | Supabase PITR / pg_dump restore into scratch project | row counts + checksum of key tables | manual runbook | Phase 05 |

## 2. Acceptance criteria → tests (Phase 01)

| AC | Scenario | Phase 00 coverage (SQL suite) | Phase 01 E2E test |
|---|---|---|---|
| 1 | Owner signs in | — | `auth.spec: owner login (+MFA)` |
| 2 | Owner creates client | RLS owner write | `clients.spec: create` |
| 3 | Owner invites member | RLS `invitations_owner` | `invites.spec: create link` |
| 4 | Member activates account | — | `invites.spec: accept, expired, reused` |
| 5 | Owner creates task quickly | RLS owner insert | `tasks.spec: quick create < 4 fields` |
| 6 | Member sees assigned task | ✅ | `my-day.spec` |
| 7 | Member can't see colleagues' tasks | ✅ (by list and by id) | `isolation.spec` UI + API |
| 8 | Member can't see financial data | ✅ settings/contacts hidden; finance tables don't exist yet | `isolation.spec` + Phase 03 re-test |
| 9 | Member starts task | ✅ | `workflow.spec` |
| 10 | Member uploads file / link | ✅ link + storage policy | `workflow.spec: upload file` |
| 11 | Member submits for review | ✅ (+ rejected without delivery) | `workflow.spec` |
| 12 | Owner requests revisions | ✅ (reviewer + feedback required) | `workflow.spec` |
| 13 | Member receives revision request | ✅ notification | `workflow.spec` |
| 14 | Member resubmits | ✅ round 2 | `workflow.spec` |
| 15 | Owner approves | ✅ | `workflow.spec` |
| 16 | Activity log keeps everything | ✅ trail + immutability | `audit.spec` |
| 17 | Overdue detected automatically | ✅ view + unit tests | `overdue.spec` (clock mocked) |
| 18 | Permissions hold via direct API | ✅ at SQL level as `authenticated` | `api-permissions.spec` via PostgREST |
| 19 | Core pages work on mobile | mockups ✅ 360–1440 | every spec at 390 px project |
| 20 | No blocking errors in core cycle | — | full-cycle spec |
| 21 | Data persists after reload | — | reload assertions |
| 22 | Original logo/icon/identity | ✅ favicon byte-identical; tokens from site CSS | visual check in review |
| 23 | No finance in member UI | nav has no finance entries | DOM assertions on member pages |
| 24 | Member can't approve own task | ✅ RPC + 2 constraints | `workflow.spec` |
| 25 | No data loss on restart | — | restart app + DB container, re-query |

## 3. Security test list (Phase 01 + 05)
- Member token: SELECT every table → only own rows; UPDATE `tasks` (deadline, status, assignee) → 0 rows; call each RPC on a colleague's task → 42501.
- Suspended token → zero rows everywhere.
- Anonymous key → nothing (all grants revoked from `anon`).
- Invite: expired, revoked, reused, wrong email, token brute force (rate limit).
- Storage: guess another task's object path → denied; signed URL expiry ≤ 10 min.
- XSS: comment/brief with `<script>`/`javascript:` URLs rendered inert; link attachments limited to http(s) (DB CHECK).
- CSRF: Server Actions' built-in origin check; no state-changing GET.
- Headers: `X-Frame-Options: DENY`, `nosniff`, `noindex` verified (done for Phase 00 build).

## 4. Data for tests
Fixtures use fake identities on the reserved `example.test` domain and are
created/destroyed by the test run. Never run against production.
