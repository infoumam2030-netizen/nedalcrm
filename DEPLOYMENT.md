# DEPLOYMENT.md — Nedal Elabid OS

**Nothing has been deployed.** No DNS was changed. Production deployment requires
explicit owner approval (master prompt §34) and Phase 05 completion.

## Targets
| Env | App host | Database | Domain |
|---|---|---|---|
| Development | local `next dev` | local Supabase (`supabase start`) or dev project | localhost |
| Staging | preview deployment (e.g. Vercel preview, or any Node 20+ host) | separate Supabase project | e.g. `os-staging.nedalmarketing.com` (protected) |
| Production | Vercel or Node host in a region close to Riyadh (e.g. Frankfurt / Bahrain availability permitting) | separate Supabase project, PITR enabled | `os.nedalmarketing.com` |

The personal site and its database are **separate** and must not be touched.

## Environment variables
See `.env.example` (names only). Rules:
- `NEXT_PUBLIC_*` values are public by design (URL + anon key only).
- `SUPABASE_SERVICE_ROLE_KEY` only on the server, never in client bundles, never in git.
- `ENABLE_MOCKUPS` must be unset in production.

## Supabase setup checklist (per environment)
1. Create project; region close to users.
2. Auth: **disable email signups**; enable TOTP MFA; set site URL + redirect URLs; password min length ≥ 10; leaked-password protection on.
3. `supabase db push` (or `db reset` in dev) to apply `supabase/migrations/*`.
4. Enable `pg_cron`; schedule: `select cron.schedule('task-alerts', '*/15 * * * *', $$select public.run_task_alerts()$$);`
5. Storage: bucket `task-files` is created by migration as **private**; confirm "public" is off.
6. Create the owner account manually (dashboard or one-off server script), then set `profiles.role = 'owner'`; enable MFA on first login.
7. Backups: daily (Pro plan) + PITR in production; run a restore drill before go-live (Phase 05).

## Release procedure (from Phase 01)
1. PR → CI: `npm run lint && npm run typecheck && npm test && npm run build` + DB tests + E2E against staging.
2. Apply migrations to staging; smoke test; owner UAT.
3. Owner approval → apply migrations to production → deploy app → smoke test.
4. Rollback: app = redeploy previous build; DB = forward-fix migration (never destructive down-migrations on prod data); PITR as last resort.

## Local run (Phase 00 deliverable)
```bash
npm install
npm run dev            # http://localhost:3000/mockups
npm test               # unit tests
npm run db:test        # needs postgresql-16 server binaries locally
npm run build && ENABLE_MOCKUPS=1 npm start   # production build with mockups
BASE_URL=http://localhost:3000 npm run check:mockups   # needs Playwright + Chromium
```
