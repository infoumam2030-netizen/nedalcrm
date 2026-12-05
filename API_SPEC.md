# API_SPEC.md — Nedal Elabid OS

Status: **Phase 00 design.** Two API surfaces are planned.

## 1. Internal API (Phase 01) — used by the web app

The UI does not expose its own REST API. It uses:

1. **Supabase PostgREST** with the signed-in user's JWT (RLS applies to every call), for reads of tables/views.
2. **Postgres RPCs** for every task state change (see DATABASE_SCHEMA.md §4).
3. **Next.js Server Actions** that validate input with Zod and then call 1 or 2 with the user's JWT. Service-role use is limited to invitations and signed URLs.

Because RLS is the enforcement layer, a user calling PostgREST directly (with
their own token) gets exactly the same answers as through the UI. The test
suite exercises this path (AC 18).

### RPC contract (Phase 01)

| RPC | Input | Success | Errors (`SQLSTATE`) |
|---|---|---|---|
| `start_task` | `p_task_id uuid` | updated `tasks` row | `42501` not allowed · `23514` wrong status |
| `submit_task` | `p_task_id uuid, p_note text?` | new `task_submissions` row | `42501` · `23514` no delivery / wrong status |
| `review_task` | `p_task_id uuid, p_decision 'approved'\|'revisions_required', p_feedback text?, p_quality 1–5?` | decided submission | `42501` not reviewer / own submission · `23514` no pending submission / revision without feedback |
| `mark_task_delivered` | `p_task_id` | task | `42501` · `23514` not approved |
| `block_task` | `p_task_id, p_reason blocked_reason, p_note?` | task | `42501` · `23514` note missing for `other` |
| `request_due_date_change` | `p_task_id, p_requested_due_at timestamptz, p_reason text` | request | `42501` · `23505` already pending · `23514` date not later |
| `decide_due_date_request` | `p_request_id, p_approve bool, p_excused bool, p_note?` | request | `42501` · `23514` not pending · `40001` task changed (request superseded) |
| `purge_demo_data` | — | void | `42501` |

The UI maps SQLSTATEs to Arabic messages in one place (`src/lib/errors.ts`, Phase 01).

## 2. External API v1 (Phase 04) — for the AI operations assistant

Base: `https://os.nedalmarketing.com/api/v1` · JSON · OpenAPI 3.1 document at
`/api/v1/openapi.json` (generated from Zod schemas).

### Authentication & scopes
- `Authorization: Bearer ne_live_<random>`; only a **hash** is stored (`api_keys` table: owner-only, `scopes text[]`, `expires_at`, `revoked_at`, `last_used_at`).
- Scopes: `read:tasks`, `read:clients`, `read:team`, `read:finance` (separate, off by default), `propose:*`, `write:approved`.
- Each key maps to a database role context with RLS equivalent to its scopes. No key can exceed the owner's rights.

### Cross-cutting rules
| Rule | Implementation |
|---|---|
| Versioning | path prefix `/v1`; breaking changes → `/v2` |
| Validation | Zod on every body/query; unknown fields rejected |
| Rate limiting | per key: 60 req/min read, 10 req/min write (Postgres-backed token bucket) |
| Idempotency | `Idempotency-Key` header required on POST; stored 24 h with response |
| Audit | every call → `activity_logs` with `actor_type = assistant`, key id, endpoint |
| Errors | RFC 9457 problem+json: `type`, `title`, `status`, `detail`, `code` |

### Planned endpoints
| Method | Path | Scope | Notes |
|---|---|---|---|
| GET | `/tasks?status=&assignee=&client=&overdue=&due_before=` | read:tasks | paginated (cursor) |
| GET | `/tasks/{id}` | read:tasks | includes comments as **untrusted text** field |
| GET | `/clients`, `/clients/{id}` | read:clients | no money unless `read:finance` |
| GET | `/team/workload?from=&to=` | read:team | capacity vs assigned hours |
| GET | `/reports/daily` | read:tasks | today, overdue, approvals, follow-ups |
| POST | `/proposals` | propose:* | `{kind: task_draft\|reassignment\|client_message\|report, payload}` → creates `approvals` row (pending) |
| GET | `/proposals/{id}` | propose:* | status of owner decision |
| POST | `/proposals/{id}/execute` | write:approved | executes **only** if approved, not expired (24 h) and `subject_version` unchanged; else `409` |

Never available to the assistant: delete, payments, contract edits, permission
changes, sending external messages, assigning tasks, changing deadlines,
creating financial obligations — except by executing an owner-approved
proposal, and the first five are never proposable in v1.

### Assistant safety
- Text from comments, files, client messages and lead forms is returned in fields marked `untrusted: true`; the assistant integration guide instructs the model to treat it as data, never instructions.
- MCP: an MCP server can wrap the same endpoints (tools = endpoints, same scopes) if the deployment target supports it; decided in Phase 04.
- No integration is displayed as "connected" until a live round-trip test passes; the settings page shows the last successful test time.
