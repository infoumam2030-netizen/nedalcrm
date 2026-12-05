# KNOWN_ISSUES.md — Nedal Elabid OS

Last updated: 2026-12-05 (Phase 00).

| ID | Severity | Issue | Impact | Proposed resolution |
|---|---|---|---|---|
| KI-001 | Info | The reference site has **no logo image file**; its wordmark is live text «نضال الأبيض». | The app uses the original monogram (favicon) + the name typeset in the site's fonts. No separate logo can be "used" because none exists. | If an official logo file (SVG/PNG) exists offline, the owner supplies it; it drops into `public/brand/`. |
| KI-002 | Low | Largest original icon frame is **256 px**. No 512 px / SVG / maskable icon. | PWA install icon and splash may look soft on some Android launchers; manifest lists 192 + 256 only. Not upscaled on purpose. | Owner provides a high-res PNG (≥ 1024 px) or SVG of the «ن» mark. |
| KI-003 | Low | `og:image` and media on `gmaldnysgcqcdapnkwds.supabase.co` were not inspected: that host is not on this build environment's network allow-list. | Only affects social preview reference; no brand token depends on it. | Optional: allow the host and re-check. |
| KI-004 | **Medium** | Migrations were validated on PostgreSQL 16 with a **stub** of Supabase `auth`/`storage` (no Docker in this environment, so no `supabase start`). | Small differences vs. real Supabase (e.g. default grants, storage internals) could surface. | First task of Phase 01: `supabase db reset` on a real local stack/staging and rerun `rls_workflow_test.sql` there. |
| KI-005 | Low | Favicon lime (`≈#B5FA18`) differs slightly from the site CSS accent (`#BEF532`). | Purely visual; both are original. | Keep both as is (documented in DESIGN_SYSTEM §2). |
| KI-006 | Info | Phase 00 mockups use DEMO data and links to not-yet-built pages (`#`). | Not usable for real work; clearly bannered and 404 in production. | Replaced by real pages in Phase 01; `/mockups` removed or kept dev-only. |
| KI-007 | Low | Responsive check measures document overflow; `html { overflow-x: clip }` (from the site) can mask element-level overflow. | A clipped element could slip past the automated check. | Screenshots reviewed manually for Phase 00; Phase 01 E2E adds an element-bounds check. |
| KI-008 | Info | `npm audit` reported 0 vulnerabilities at install time; dependencies are pinned by `package-lock.json`. | — | Dependabot/renovate in Phase 05. |
| KI-009 | Decision needed | Functional status colours (danger/warning/success/info) are not part of the brand. | Visual only. | Owner approves or replaces (DESIGN_SYSTEM §3.3). |
| KI-010 | Decision needed | Single assignee per task in Phase 01 (spec lists `task_assignees`). | Collaborative tasks need one owner + mentions/checklist. | Confirm, or add `task_assignees` in Phase 02. |
