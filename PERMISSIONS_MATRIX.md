# PERMISSIONS_MATRIX.md — Nedal Elabid OS

Roles: **Owner** (Nedal Elabid), **Member** (team, least privilege by default),
**Reviewer** = a Member with `can_review = true`, only for tasks where they are
the designated `reviewer_id`. **Suspended** accounts get nothing. **Anonymous**
gets nothing (no public registration).

Enforcement column: where the rule is enforced. **RLS** = Postgres row policy,
**RPC** = check inside a SECURITY DEFINER function, **TRG** = trigger,
**CHK** = table constraint, **GRANT** = column privilege. UI hiding is never
the enforcement. ✅ = allowed, ❌ = denied, ◐ = partial (see note).
"Tested" refers to `supabase/tests/rls_workflow_test.sql` (Phase 00).

## Phase 01 scope

| Capability | Owner | Member | Reviewer (extra) | Enforcement | Tested |
|---|---|---|---|---|---|
| Sign in | ✅ (+MFA) | ✅ | | Supabase Auth | Phase 01 E2E |
| Self-register | ❌ | ❌ | | Auth signups disabled; invite only | Phase 01 E2E |
| Invite / suspend members, set role & `can_review` | ✅ | ❌ | | RLS `invitations_owner`, TRG `profiles_guard` | ✅ (self-promotion denied) |
| Read team directory (name, avatar, title) | ✅ | ✅ | | RLS `profiles_read` | ✅ |
| Read private profile (phone, capacity) | ✅ all | ◐ own only | | RLS `profile_private_self` | ✅ |
| Create / edit clients | ✅ | ❌ | | RLS | ✅ |
| Read client name/status | ✅ all | ◐ only clients of tasks assigned/reviewed by them, or as account manager | ◐ | RLS `clients_read` + `private.can_access_client` | ✅ |
| Read client contacts & notes | ✅ | ❌ (◐ if account manager) | | RLS `client_contacts_read` | ✅ |
| Create / edit / assign / reassign tasks | ✅ | ❌ | | RLS (no member INSERT/UPDATE policy on tasks) | ✅ |
| See tasks | ✅ all incl. deleted | ◐ own (assignee) | ◐ + tasks they review | RLS `tasks_read` | ✅ (colleague task invisible) |
| Change deadline | ✅ | ❌ (request only) | ❌ | no UPDATE policy; RPC `request_due_date_change` | ✅ |
| Approve deadline request (+excuse delay) | ✅ | ❌ | ❌ | RPC `decide_due_date_request` | ✅ |
| Start / block / submit own task | ✅ | ✅ own | | RPC actor check | ✅ (colleague task denied) |
| Submit without delivery file/link | ❌ | ❌ | | RPC | ✅ |
| Upload attachment / link | ✅ | ✅ on own tasks | ✅ on reviewed tasks | RLS `attachments_insert`, Storage policy | ✅ |
| Delete attachment | ✅ | ◐ own & not yet submitted | | RLS | — |
| Comment / help request | ✅ | ✅ on accessible tasks | ✅ | RLS `comments_insert` | ✅ (colleague task denied) |
| Tick checklist item | ✅ | ✅ (`is_done` only) | | RLS + GRANT | — |
| Approve / request revisions | ✅ | ❌ | ✅ only designated tasks, never own | RPC `review_task` + CHK `tasks_no_self_review` + CHK `decided_by <> submitted_by` | ✅ |
| Mark delivered | ✅ | ❌ | ✅ designated | RPC | ✅ |
| Approval Center | ✅ all | ◐ sees own pending items in the view only | ◐ submissions they review | RLS on underlying tables | ✅ |
| Notifications | own | own | own | RLS `notifications_own`; GRANT `read_at` only | ✅ |
| Read activity log | ✅ all | ◐ entries of tasks they can access | ◐ | RLS `activity_read` | ✅ (colleague trail invisible) |
| Modify / delete activity log | ❌ | ❌ | ❌ | TRG `activity_logs_immutable` + REVOKE | ✅ |
| Read scoring rules (general rules) | ✅ | ✅ | | RLS | ✅ |
| Change scoring weights | ✅ (new version; sum must be 100) | ❌ | ❌ | RLS insert policy + CHK | ✅ |
| Read own performance | ✅ all | ◐ own only | | Phase 01 view filtered by `private.uid()` | Phase 01 |
| Settings (VAT, alerts, timezone) | ✅ | ❌ | ❌ | RLS `settings_owner` | ✅ |
| Purge DEMO data | ✅ | ❌ | ❌ | RPC owner check | ✅ |
| Trash / restore | ✅ | ❌ | ❌ | RLS (owner only sees `deleted_at` rows) | Phase 01 |

## Later phases (designed now, enforced when built)

| Capability | Owner | Member | Mechanism |
|---|---|---|---|
| Revenues, invoices, payments, expenses, profitability | ✅ | ❌ never | Owner-only tables; no member policies at all |
| Package prices, contract value, team salaries/costs | ✅ | ❌ never | Owner-only tables (`client_contracts`, `team_member_costs`) |
| Package deliverable counts (no prices) | ✅ | ◐ for their client tasks | view without money columns |
| Leads & deals | ✅ | ❌ (unless owner grants sales role later) | RLS |
| Quotations | ✅ | ❌ | RLS |
| Assistant API keys | ✅ create/revoke | ❌ | owner-only table, hashed keys, scopes READ/PROPOSE/APPROVED_WRITE |
| Data export (CSV) | ✅ | ◐ own tasks only | server action re-uses RLS-bound client |

## Assistant permission levels (Phase 04)

| Level | Can | Cannot ever (without explicit, fresh owner approval) |
|---|---|---|
| READ | read data its key's scope allows | — |
| PROPOSE | create `approvals` rows (`requested_by_type = assistant`) | execute anything |
| APPROVED_WRITE | execute the exact approved operation if `approvals.status = approved` and `subject_version` still matches | delete data, pay, edit contracts, change permissions, send external messages, assign tasks, change deadlines, create financial obligations |
