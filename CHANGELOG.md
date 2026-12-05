# CHANGELOG.md — Nedal Elabid OS

Format: Keep a Changelog. Dates are Asia/Riyadh.

## [0.1.0] — 2026-12-06 — Phase 01: Core Operations MVP (built; awaiting Supabase connection and owner approval)

### Added
- Auth: login/logout, password reset via `/auth/confirm`, session refresh in `proxy.ts`, one-time `/setup` for the owner, invitation links (hash-only storage), TOTP MFA with mandatory enrolment for the owner.
- MFA enforced in Postgres (`private.session_ok`): accounts with a verified factor get no rows from aal1 sessions.
- Owner pages: overview, approval center, clients (list/create/edit, owner-only contacts), team (invite/revoke, reviewer flag, suspend), settings (scoring weights versions, DEMO seed/purge).
- Tasks: quick create + checklist, list and kanban with filters, task page with workflow actions via RPCs, direct-to-Storage uploads, 10-minute signed downloads, comments + help requests, review rounds, immutable activity timeline.
- Member pages: My Day, calendar (month grid / mobile agenda), notifications, performance, account, search (Ctrl+K).
- `seed_demo_data()` RPC; performance scoring module with unit tests.
- Arabic step-by-step Supabase + Vercel guide in DEPLOYMENT.md.

### Changed
- `typecheck` runs `next typegen` first. Removed Phase 00 mockups and `check:mockups`.

### Tests (run)
- Unit 19/19, DB 70/70, typecheck, lint, build — all passing. Signed-in flows not yet run on real Supabase (KI-011).

## [0.0.1] — 2026-12-05 — Phase 00: Architecture & Design (approved by owner)

### Added
- Next.js 16 + TypeScript + Tailwind 4 project, Arabic RTL root layout, self-hosted brand fonts (IBM Plex Sans Arabic, JetBrains Mono).
- Original brand favicon from nedalmarketing.com (byte-identical) + derived 180/192/256 px icons, web manifest.
- Design tokens extracted from the reference site (`src/app/globals.css`) and `DESIGN_SYSTEM.md`.
- Domain modules: task statuses, transition rules, overdue rule, Riyadh time helpers, with 14 unit tests.
- Draft Phase 01 database: 20 tables, RLS on all, workflow RPCs, audit triggers, notifications with dedupe, versioned scoring weights, private storage bucket.
- Local PostgreSQL test harness with 56 RLS/workflow checks.
- 7 Phase 00 UI mockups (login, owner overview, approvals, tasks list/kanban, quick create, employee My Day, employee task page) + 16 screenshots; responsive check at 5 widths.
- Security headers, noindex/robots, production 404 for mockups via `proxy.ts`.
- Documentation set: README, CLAUDE, DESIGN_SYSTEM, ARCHITECTURE, DATABASE_SCHEMA, PERMISSIONS_MATRIX, DEVELOPMENT_PLAN, API_SPEC, TEST_PLAN, REVIEW_REPORT, KNOWN_ISSUES, DEPLOYMENT.
