# DATABASE_SCHEMA.md — Nedal Elabid OS

Implemented as **draft migrations** (Phase 00) and validated against a real
PostgreSQL 16 server with a Supabase auth/storage stand-in:

- `supabase/migrations/20261205000100_core_schema.sql` — Phase 01 core
- `supabase/migrations/20261205000200_storage.sql` — private `task-files` bucket + policies
- `supabase/tests/rls_workflow_test.sql` — 56 checks, run with `npm run db:test`

The master prompt's full table list (§24) is the **target**; only the tables
needed for Phase 01 are created now. Later phases add their own migrations.

## 1. ERD (Phase 01)

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "id"
  PROFILES ||--o| PROFILE_PRIVATE : "owner+self only"
  PROFILES ||--o{ INVITATIONS : "created_by"
  PROFILES ||--o{ CLIENTS : "account_manager"
  CLIENTS ||--o| CLIENT_CONTACTS : "owner+AM only"
  CLIENTS ||--o{ PROJECTS : has
  CLIENTS ||--o{ TASKS : has
  PROJECTS ||--o{ TASKS : groups
  SERVICE_CATEGORIES ||--o{ TASKS : categorises
  PROFILES ||--o{ TASKS : "assignee / reviewer / created_by"
  TASKS ||--o{ TASK_CHECKLIST_ITEMS : has
  TASKS ||--o{ TASK_DEPENDENCIES : "depends on"
  TASKS ||--o{ TASK_SUBMISSIONS : "review rounds"
  TASKS ||--o{ TASK_ATTACHMENTS : has
  TASK_SUBMISSIONS ||--o{ TASK_ATTACHMENTS : "delivered in"
  TASKS ||--o{ TASK_COMMENTS : has
  TASKS ||--o{ DUE_DATE_REQUESTS : "extension requests"
  PROFILES ||--o{ NOTIFICATIONS : receives
  PROFILES ||--o{ NOTIFICATION_PREFERENCES : sets
  PROFILES ||--o{ ACTIVITY_LOGS : "actor"
  PROFILES ||--o{ SCORING_RULES : "created_by (versioned)"
  APPROVALS }o--|| PROFILES : "requested_by / decided_by"
```

Phase 02–04 extension (target, not yet created):

```mermaid
erDiagram
  SERVICES ||--o{ PACKAGE_ITEMS : ""
  PACKAGES ||--o{ PACKAGE_ITEMS : ""
  CLIENTS ||--o{ CLIENT_PACKAGES : ""
  CLIENT_PACKAGES ||--o{ PACKAGE_CYCLES : "monthly cycles"
  PACKAGE_CYCLES ||--o{ DELIVERABLES : "agreed/done/approved/delivered"
  DELIVERABLES ||--o{ TASKS : "counted once via unique(task_id)"
  CLIENTS ||--o{ CONTENT_ITEMS : "content calendar"
  CONTENT_ITEMS ||--o{ TASKS : "one task per stage"
  CLIENTS ||--o{ ADDITIONAL_REQUESTS : ""
  LEADS ||--o| DEALS : ""
  DEALS ||--o| CLIENTS : "won => client (idempotent)"
  CLIENTS ||--o{ CLIENT_CONTRACTS : "owner only"
  CLIENTS ||--o{ QUOTATIONS : ""
  QUOTATIONS ||--o{ QUOTATION_ITEMS : "price snapshot"
  CLIENTS ||--o{ INVOICES : "owner only"
  INVOICES ||--o{ INVOICE_ITEMS : ""
  INVOICES ||--o{ PAYMENTS : "partial payments"
  CLIENTS ||--o{ EXPENSES : "direct costs (optional)"
  PROFILES ||--o{ SCORE_SNAPSHOTS : ""
```

## 2. Tables (Phase 01)

| Table | Purpose | Key constraints |
|---|---|---|
| `profiles` | Directory: name, avatar, job title, `role` (`owner`/`member`), `can_review`, `status` | PK = `auth.users.id`; members can't change role/capability/status (trigger) |
| `profile_private` | Email, phone, work days, weekly capacity hours | self + owner only |
| `invitations` | Owner-issued invites | stores **SHA-256 of token only**; `expires_at`; one open invite per email (partial unique) |
| `clients` | Client identity & status, renewal date | unique live name (case-insensitive); **no money columns** |
| `client_contacts` | Contact person, phones, email, links, notes | owner + account manager only |
| `projects` | Optional grouping under a client | project must belong to the task's client (trigger) |
| `service_categories` | Task category lookup (seeded) | unique name |
| `tasks` | The unit of work | human number `T-1001…`; `tasks_no_self_review`; blocked ⇔ reason; `version` bumps on material change |
| `task_checklist_items` | Subtasks | members may update **only** `is_done` (column grant) |
| `task_dependencies` | Task → depends on task | no self-dependency |
| `task_submissions` | One row per "send for review" = revision history + decision + quality rating 1–5 | one pending per task; `decided_by <> submitted_by`; revisions need feedback |
| `task_attachments` | Files (storage path) or links, `reference` or `delivery` | kind/path/url consistency; http(s) only; bound to a submission once submitted (immutable for member) |
| `task_comments` | Comments and help requests | author = caller |
| `due_date_requests` | Deadline extension requests + `excused` flag | one pending per task; superseded automatically if task changes |
| `approvals` | Generic approvals (assistant proposals, quotes…) for later phases | `subject_version` for staleness |
| `notifications` | In-app notifications | `unique(user_id, dedupe_key)` ⇒ no duplicates |
| `notification_preferences` | Per-user per-type opt-out | |
| `activity_logs` | Append-only audit | UPDATE/DELETE blocked by trigger for everyone; insert only via definer functions |
| `scoring_rules` | Versioned weights | each weight ≥ 0 and **sum = 100** (CHECK); insert-only (history kept) |
| `application_settings` | VAT 0.15, timezone, currency, renewal alert days | owner only |

Enums: `app_role`, `account_status`, `client_status` (new/active/paused/needs_attention/ended/archived),
`task_status` (8 statuses from §08), `task_priority`, `blocked_reason` (6 reasons from §08),
`attachment_kind`, `attachment_purpose`, `review_decision`, `request_status`, `comment_kind`, `actor_type`.

## 3. Task state machine (enforced in SQL trigger `private.tasks_guard` and mirrored in `src/lib/domain/task.ts`)

```mermaid
stateDiagram-v2
  [*] --> todo
  todo --> in_progress: start (assignee/owner)
  todo --> blocked
  in_progress --> in_review: submit (needs ≥1 delivery file/link)
  in_progress --> blocked: reason required
  blocked --> in_progress
  blocked --> todo: owner
  in_review --> approved: reviewer/owner (not the submitter)
  in_review --> revisions_required: feedback required
  revisions_required --> in_review: resubmit (round n+1)
  revisions_required --> in_progress
  approved --> delivered: owner/reviewer
  approved --> revisions_required: owner
  todo --> cancelled: owner
  in_progress --> cancelled: owner
  in_review --> cancelled: owner
  revisions_required --> cancelled: owner
  blocked --> cancelled: owner
  cancelled --> todo: owner (restore)
  delivered --> [*]
```

- **Overdue** = `status ∉ {approved, delivered, cancelled}` and `due_at < now()`. Never stored or chosen.
- **Blocked** never changes `due_at`.
- **"Completed"**: `completed_at` is set on `delivered`. Phase 02 lets each service
  category define whether its completion point is `approved` or `delivered`.

## 4. Workflow RPCs (SECURITY DEFINER, `search_path = ''`)

| Function | Who | Effect |
|---|---|---|
| `start_task(task)` | assignee, owner | → in_progress, sets `started_at` |
| `submit_task(task, note)` | assignee, owner | requires an unsubmitted delivery attachment; creates round n; → in_review; notifies reviewer + owners |
| `review_task(task, decision, feedback, quality)` | designated reviewer with `can_review`, or owner; never the submitter | records decision; → approved / revisions_required; notifies assignee |
| `mark_task_delivered(task)` | owner / reviewer | approved → delivered |
| `block_task(task, reason, note)` | assignee, owner | → blocked (note required for `other`); notifies owners |
| `request_due_date_change(task, at, reason)` | assignee | creates pending request; notifies owners |
| `decide_due_date_request(req, approve, excused, note)` | owner | moves deadline if approved; `excused` removes it from punctuality score; stale requests are superseded |
| `run_task_alerts(now)` | `pg_cron` only (no API grant) | due-soon / overdue notifications, idempotent |
| `purge_demo_data()` | owner | deletes `is_demo` rows only |

## 5. Scoring inputs (Phase 01 basic, Phase 04 advanced)

Employee score (weights from latest `scoring_rules` version effective at the period start):
- completion: approved/delivered tasks ÷ tasks due in period, weighted by `estimated_hours` (size-aware, not a raw count)
- punctuality: `first_submitted_at <= due_at` (with `due_at` after any **excused** extension); waiting-for-manager time is excluded because the clock stops at submission
- quality: mean `quality_rating` from reviewers (documented rating, not revision count alone)
- communication: Phase 04 (updates/comments cadence); until then shown as "بيانات غير كافية للتقييم"
- fewer than N data points (default 3 tasks) ⇒ "بيانات غير كافية للتقييم", never 0 or 100.

Historical reports reference the `scoring_rules.version` used (snapshots table in Phase 04).

## 6. Indexing & performance

- Every foreign key has a leading index (**asserted by a test**).
- Partial indexes for hot paths: open tasks per assignee by due date, pending submissions, unread notifications, live clients by renewal date.
- RLS helpers are `STABLE SECURITY DEFINER` and always called as `(select private.fn(...))` so Postgres evaluates them once per statement where possible.

## 7. Deletion & retention

- Business records use `deleted_at` (soft delete; owner sees trash, members never see deleted rows).
- Users are **suspended**, not deleted (`status = 'suspended'` ⇒ every policy denies). Deleting an auth user with history is blocked by FKs from `activity_logs`.
- Activity log is never modified. Issued invoices (Phase 03) will be cancelled via status + credit note, never deleted.

## 8. Not yet validated against real Supabase

The local harness stubs `auth.uid()`, the API roles and `storage.*`. Before
Phase 01 sign-off the migrations must also be applied with `supabase db reset`
on a real local Supabase stack / staging project (KNOWN_ISSUES KI-004).
