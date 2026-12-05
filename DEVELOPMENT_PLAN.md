# DEVELOPMENT_PLAN.md — Nedal Elabid OS

Rule: **one phase at a time. No phase starts before the owner approves the previous one.**
Nothing unfinished is shown to users as working (later-phase menu items are
visibly disabled with their phase tag, as in the mockups).

| Phase | Status |
|---|---|
| 00 — Architecture & Design | **Approved by owner (2026-12-05)** |
| 01 — Core Operations MVP | **Built (branch `claude/phase-01`)**; waiting for Supabase + Vercel connection, real-run tests and owner approval |
| 02 — Packages & Content | Not started |
| 03 — Sales & Finance | Not started |
| 04 — Intelligence & Integrations | Not started |
| 05 — Production Readiness | Not started |

---

## 1. Core user flows (designed in Phase 00)

### F1 — Owner morning check (target < 60 s)
Login → **نظرة عامة** → greeting by Riyadh time → 4 numbers (due today,
overdue, awaiting approval, clients needing attention) → **يحتاج تدخلك الآن**
list → tap item → lands on the exact record (approval card / task / client).

### F2 — Create & assign a task (target < 30 s)
«مهمة جديدة» → title, client, assignee, deadline (quick chips: today 6 pm,
tomorrow, +3 days, next week; Riyadh time) → workload warning if assignee > 85%
(never blocking) → «إنشاء وإسناد». Advanced options collapsed. Manual
assignment by owner = approval; no extra step. Assignee is notified.

### F3 — Employee executes a task (≤ 3 taps to reach it)
Login → **يومي** (auto-sorted: overdue → priority → due time) → tap task card →
everything in one page (brief, references, checklist, activity) → «بدء التنفيذ»
→ add file/link → «إرسال للمراجعة». No manual progress percentage.

### F4 — Review loop
Submission appears in the reviewer's/owner's Approval Center with round number,
note and delivery links → «اعتماد» (optional quality 1–5) **or** «طلب تعديل»
(feedback required) → employee notified → resubmits (round n+1) → approved →
«تم التسليم» if the task type needs delivery/publishing.

### F5 — Blocked / extension
Employee: «متوقفة» with one of six reasons (deadline unchanged), or «طلب تمديد»
with reason and new date → owner decides; may mark "not attributable to
employee" (excluded from punctuality score).

### F6 — Invite a team member
Owner → الفريق → «دعوة» (name, email, role, reviewer capability) → single-use
link valid 72 h (configurable) → member sets password → lands on **يومي**.

## 2. Phase 01 — Core Operations MVP (proposed breakdown)

Deliverable: a real system on a real database, usable daily on its own.

| # | Work package | Acceptance criteria (§32) |
|---|---|---|
| 1.1 | Supabase projects dev + staging; apply migrations with `supabase db reset`; pg_cron job | 21, 25 |
| 1.2 | Auth: login, logout, password reset, session refresh, owner MFA (TOTP), signups disabled | 1 |
| 1.3 | Invitations: create/revoke/expire, accept page, user + profile creation (service role, server only) | 3, 4 |
| 1.4 | App shells (owner / team), route groups, optimistic redirect in `proxy.ts`, server-side role checks | 7, 8, 23 |
| 1.5 | Clients: list, create, edit, archive, profile tabs (overview, tasks, files & links); finance tabs hidden until Phase 03 | 2 |
| 1.6 | Team: list, profile, capacity, suspend; basic workload bar | — |
| 1.7 | Tasks: quick create, advanced options, list/kanban/calendar views, filters & saved views, My Tasks, Overdue, Review Queue, Completed | 5, 17 |
| 1.8 | Task page: brief, checklist, attachments (Storage, signed URLs), links, comments, help request, activity | 10 |
| 1.9 | Workflow actions via RPCs: start, block, submit, review, deliver, extension request/decision | 9, 11–15, 24 |
| 1.10 | Approval Center (submissions + extension requests) | 12, 15 |
| 1.11 | Notifications: in-app list, unread badge, read state, per-user preferences, overdue/due-soon cron | 13 |
| 1.12 | Activity log UI (task timeline; owner global log) | 16 |
| 1.13 | Basic performance: per-member completion / punctuality / quality with "بيانات غير كافية للتقييم" | — |
| 1.14 | Global search (Ctrl+K) across clients, tasks, team, scoped by RLS; owner quick actions | — |
| 1.15 | DEMO seed (dev/staging only) per §30 + owner purge button | — |
| 1.16 | Tests: Vitest units, SQL RLS suite on real Supabase, Playwright E2E for all 25 criteria at 360/390/430/tablet/desktop | 18–20, all |
| 1.17 | REVIEW_REPORT for Phase 01 with screenshots + results | — |

Out of scope for Phase 01: packages, content calendar, sales, finance, quotations, reports, API keys, external notifications, PWA install.

## 3. Phase 02 — Packages & Content
Services catalogue, packages & items, client packages with monthly cycles,
deliverables (agreed / executed / approved / delivered / remaining, counted
once per task via unique constraint), recurring tasks with idempotency key
`(rule_id, occurrence_date)`, task templates, content calendar & workflow
(one content item, one task per stage, no duplicates), workload management,
additional requests (no task or money until approved).

## 4. Phase 03 — Sales & Finance
Leads (Kanban, sources), deals, idempotent conversion (unique `deal_id` on
client/contract/first invoice), quotations with price snapshots + PDF,
contracts, invoices (numeric money, VAT 15% default, inclusive/exclusive, per
item), partial payments, expenses (categories §15), profitability (service
revenue excl. VAT and client-funded ad budgets), renewals & alerts (30/14/7/0).
Internal invoices are **not** ZATCA e-invoices; official e-invoicing is a separate, verified phase.

## 5. Phase 04 — Intelligence & Integrations
Advanced scoring (client relationship, operational delivery, profitability)
with snapshots, daily/weekly/monthly reports, client report (owner approval to
send), forecast (deal value × probability, separated from confirmed revenue),
`/api/v1` with OpenAPI, scoped/expiring/revocable keys, rate limits,
idempotency keys, assistant proposals via `approvals`, optional MCP server,
external notifications, lead integrations (each shown as connected only after a real tested connection).

## 6. Phase 05 — Production readiness
Security review, permission test sweep, performance budget, responsive pass,
**backup restore drill**, UAT with the owner and one team member, production
deployment to `os.nedalmarketing.com` **only with owner approval** (DNS change too).
