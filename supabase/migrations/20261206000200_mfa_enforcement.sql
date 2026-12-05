-- =====================================================================
-- MFA is enforced by the database, not only by the UI.
-- A user who has a verified MFA factor gets NO access from a session that has
-- not completed the second factor (JWT claim aal <> 'aal2'): private.uid()
-- returns null and private.is_owner() returns false, so every RLS policy,
-- RPC and Storage policy built on them denies the request.
-- Users without a verified factor keep working with aal1 (members: optional MFA;
-- the owner is required to enrol by the app before any owner page renders).
-- =====================================================================

create or replace function private.session_ok(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = p_user and f.status::text = 'verified'
      )
$$;

create or replace function private.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.profiles p
  where p.id = (select auth.uid()) and p.status = 'active'
    and (select private.session_ok(p.id))
$$;

create or replace function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active' and p.role = 'owner'
      and (select private.session_ok(p.id))
  )
$$;

-- Re-point the task helpers at private.uid() so they inherit the same rule.
create or replace function private.can_access_task(p_task_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tasks t
    join public.profiles p on p.id = (select private.uid())
    where t.id = p_task_id
      and (
        p.role = 'owner'
        or (t.deleted_at is null and t.assignee_id = p.id)
        or (t.deleted_at is null and t.reviewer_id = p.id and p.can_review)
      )
  )
$$;

create or replace function private.can_review_task(p_task_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tasks t
    join public.profiles p on p.id = (select private.uid())
    where t.id = p_task_id and t.deleted_at is null
      and t.assignee_id <> p.id
      and (p.role = 'owner' or (t.reviewer_id = p.id and p.can_review))
  )
$$;

revoke all on function private.session_ok(uuid) from public;
grant execute on function private.session_ok(uuid) to authenticated;
