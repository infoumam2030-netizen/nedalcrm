# CHANGELOG.md — Nedal Elabid OS

Format: Keep a Changelog. Dates are Asia/Riyadh.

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
