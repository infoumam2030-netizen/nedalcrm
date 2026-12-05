# Nedal Elabid — Personal Business Management & Operations System

نظام تشغيل وإدارة أعمال خاص بـ **Nedal Elabid (نضال الأبيض)**: العملاء، الفريق، المهام،
المراجعة والاعتماد، والإشعارات — ثم الباقات والمحتوى والمبيعات والمالية في مراحل لاحقة.

> **Status: Phase 01 — Core Operations MVP, built.** Waiting for the Supabase + Vercel
> connection (see [DEPLOYMENT.md](DEPLOYMENT.md), Arabic step-by-step guide), a real-run
> test, and owner approval. Phase 00 was approved on 2026-12-05.

- Brand reference: https://nedalmarketing.com/ (tokens and icon extracted from the live site)
- Planned deployment: `os.nedalmarketing.com` (not deployed; requires owner approval)
- Private application: no public registration, `noindex` everywhere.

## Quick start
```bash
npm install
cp .env.example .env.local   # Supabase URL + keys of a dev project
npm run dev                  # http://localhost:3000 (without keys: "not configured" page)
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm test` | Vitest unit tests (domain rules) |
| `npm run db:test` | Applies migrations to a throwaway PostgreSQL 16 and runs RLS/workflow tests (needs `postgresql-16` server binaries) |
| `npm run typecheck` / `npm run lint` | TypeScript / ESLint |
| `npm run build` | Production build |

## Documentation
| File | Contents |
|---|---|
| [REVIEW_REPORT.md](REVIEW_REPORT.md) | **Start here** — what Phases 00/01 delivered, test results, decisions, approval steps |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Brand tokens extracted from nedalmarketing.com |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design and rationale |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | ERD, tables, state machine, RPCs |
| [PERMISSIONS_MATRIX.md](PERMISSIONS_MATRIX.md) | Who can do what, and where it is enforced |
| [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) | User flows, phases, Phase 01 breakdown |
| [API_SPEC.md](API_SPEC.md) | Internal RPC contract, future assistant API |
| [TEST_PLAN.md](TEST_PLAN.md) | Test layers, acceptance criteria mapping |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | Open issues and decisions needed |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Environments, Supabase checklist, release procedure |
| [CHANGELOG.md](CHANGELOG.md) | Version history |
| [CLAUDE.md](CLAUDE.md) | Rules for AI-assisted development in this repo |
