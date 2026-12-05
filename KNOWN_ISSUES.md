# KNOWN_ISSUES.md — Nedal Elabid OS

Last updated: 2026-12-06 (Phase 01 build).

| ID | Severity | Issue | Impact | Proposed resolution |
|---|---|---|---|---|
| KI-001 | Info | The reference site has **no logo image file**; its wordmark is live text «نضال الأبيض». | The app uses the original monogram (favicon) + the name typeset in the site's fonts. No separate logo can be "used" because none exists. | If an official logo file (SVG/PNG) exists offline, the owner supplies it; it drops into `public/brand/`. |
| KI-002 | Low | Largest original icon frame is **256 px**. No 512 px / SVG / maskable icon. | PWA install icon and splash may look soft on some Android launchers; manifest lists 192 + 256 only. Not upscaled on purpose. | Owner provides a high-res PNG (≥ 1024 px) or SVG of the «ن» mark. |
| KI-003 | Low | `og:image` and media on `gmaldnysgcqcdapnkwds.supabase.co` were not inspected: that host is not on this build environment's network allow-list. | Only affects social preview reference; no brand token depends on it. | Optional: allow the host and re-check. |
| KI-004 | **Medium** (still open) | Migrations were validated on PostgreSQL 16 with a **stub** of Supabase `auth`/`storage` (no Docker in this environment, so no `supabase start`). | Small differences vs. real Supabase (e.g. default grants, storage internals) could surface. | First task of Phase 01: `supabase db reset` on a real local stack/staging and rerun `rls_workflow_test.sql` there. |
| KI-005 | Low | Favicon lime (`≈#B5FA18`) differs slightly from the site CSS accent (`#BEF532`). | Purely visual; both are original. | Keep both as is (documented in DESIGN_SYSTEM §2). |
| KI-006 | ~~Info~~ Resolved | Phase 00 mockups. | — | Removed in Phase 01; real pages replace them. |
| KI-007 | Low | Responsive check measures document overflow; `html { overflow-x: clip }` (from the site) can mask element-level overflow. | A clipped element could slip past the automated check. | Screenshots reviewed manually for Phase 00; Phase 01 E2E adds an element-bounds check. |
| KI-008 | Info | `npm audit` reported 0 vulnerabilities at install time; dependencies are pinned by `package-lock.json`. | — | Dependabot/renovate in Phase 05. |
| KI-009 | Decision needed | Functional status colours (danger/warning/success/info) are not part of the brand. | Visual only. | Owner approves or replaces (DESIGN_SYSTEM §3.3). |
| KI-010 | Decision needed | Single assignee per task in Phase 01 (spec lists `task_assignees`). | Collaborative tasks need one owner + mentions/checklist. | Confirm, or add `task_assignees` in Phase 02. |
| KI-011 | **High** | Phase 01 has not run against a real Supabase project yet (connection deferred by owner). Login, MFA, invites, password-reset email, Storage upload/download and all signed-in pages are implemented but **untested end-to-end**. | Runtime issues may appear on first run. | Connect Supabase + Vercel (DEPLOYMENT.md), then run the full cycle, screenshots and Playwright E2E for the 25 criteria before asking for Phase 01 approval. |
| KI-012 | Low | Deleting an unsubmitted attachment or purging DEMO data removes DB rows but not the Storage objects. | Orphan files use storage space; they stay private. | Scheduled cleanup job (Phase 05) or owner "clean files" action. |
| KI-013 | Info | Performance "communication" component is not measured automatically. | Score re-weights over completion/punctuality/quality. | Define the measure with the owner (e.g. response time to comments, early blocker reports). |
| KI-014 | Info | DEMO contract value (2,000 SAR/month) and the demo invoice (2,000 + 300 VAT = 2,300, paid) are not created. | Finance tables belong to Phase 03 (owner-only tables by design). | Added to the DEMO seed in Phase 03. |
| KI-015 | Low | Owner MFA recovery has no in-app path. | Losing the authenticator locks the owner out. | Remove the factor from Supabase dashboard (DEPLOYMENT.md troubleshooting); recovery codes in Phase 05. |
| KI-016 | Low | Not yet built from the 1.x breakdown: saved views, per-user notification preferences UI (table exists), owner-wide activity log page (overview shows latest 8), client archive/soft-delete button (status "archived" is available). | Convenience only. | Phase 01 polish after first real run, or Phase 02. |
| KI-017 | Low | Login brute-force protection relies on Supabase Auth rate limits; invite tokens are 256-bit random (not guessable). | — | Review Supabase rate-limit settings at setup. |
