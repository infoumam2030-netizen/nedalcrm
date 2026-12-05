# CLAUDE.md — working rules for this repository

@AGENTS.md

## Project
Nedal Elabid OS — private business operations system (Arabic, RTL, Asia/Riyadh, SAR).
Governance: Owner/CEO Nedal Elabid decides; ChatGPT reviews ops/quality; Claude Code implements.
Current phase is in DEVELOPMENT_PLAN.md. **Never start the next phase without owner approval.**

## Non-negotiables
- Brand = nedalmarketing.com. Use only tokens in `src/app/globals.css` and assets in `public/brand/original/`. Never redraw/generate logos. Never use "Golden Bee" or another company's identity.
- Authorization lives in Postgres (RLS + SECURITY DEFINER RPCs with `search_path = ''`). UI hiding is never a control. Members must not get UPDATE on `tasks`; add an RPC instead.
- Sensitive data (money, contacts, salaries) goes in owner-only tables, never as columns on member-readable tables.
- Every new table: RLS enabled, FK indexes, policies + tests in `supabase/tests/`. `npm run db:test` must stay green (it asserts RLS coverage and FK indexes).
- Overdue is computed (`task_is_overdue` / `isOverdue`); keep SQL and TS rules identical.
- Timestamps `timestamptz`, displayed with `src/lib/time/riyadh.ts`. Money: `numeric(14,2)` + decimal strings, never JS floats.
- Activity log is append-only. Don't log secrets.
- No real business data in code. Demo rows carry `is_demo = true` and the DEMO tag.
- Do not deploy, change DNS, or touch the personal website or its database.
- Never claim a test passed unless it was run; record results in REVIEW_REPORT.md.

## Next.js 16 specifics (read node_modules/next/dist/docs first)
- `proxy.ts` replaces middleware; use it only for optimistic redirects.
- `cacheComponents` is on: request-time values (`new Date()`, cookies) require `await connection()` or a Suspense boundary.
- Tailwind 4 runs through the `@tailwindcss/turbopack` loader in `next.config.ts` — don't remove it.

## Commands
`npm run dev` · `npm test` · `npm run db:test` · `npm run lint` · `npm run typecheck` · `npm run build` · `npm run check:mockups`
