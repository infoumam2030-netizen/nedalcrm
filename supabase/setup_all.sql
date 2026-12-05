-- ONE-SHOT SETUP for a NEW, EMPTY Supabase project (Nedal Elabid OS).
-- Generated from supabase/migrations/* in order. Paste once in SQL Editor and Run.
-- Do NOT run on the personal website's database. Do NOT run twice.

-- ===== 20261205000100_core_schema.sql =====
-- =====================================================================
-- Nedal Elabid OS — Phase 01 core schema (DRAFT, Phase 00 deliverable)
-- Scope: identity, team, clients, projects, tasks, review workflow,
--        deadline requests, notifications, activity log, scoring rules.
-- Out of scope (later phases): packages, content, sales, finance, API keys.
-- Conventions:
--   * every timestamp is timestamptz (stored UTC, displayed Asia/Riyadh)
--   * uuid primary keys; tasks also get a human number (T-1001)
--   * soft delete via deleted_at on business records
--   * is_demo marks DEMO rows so they can be purged safely
--   * members never UPDATE tasks directly: workflow goes through
--     SECURITY DEFINER RPCs below that check actor + transition
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.app_role as enum ('owner', 'member');
create type public.account_status as enum ('active', 'suspended');
create type public.client_status as enum ('new', 'active', 'paused', 'needs_attention', 'ended', 'archived');
create type public.project_status as enum ('active', 'on_hold', 'completed', 'cancelled');
create type public.task_status as enum (
  'todo', 'in_progress', 'in_review', 'revisions_required',
  'approved', 'delivered', 'blocked', 'cancelled'
);
create type public.task_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.blocked_reason as enum (
  'waiting_client_files', 'waiting_client_reply', 'waiting_manager_review',
  'waiting_teammate', 'technical_issue', 'other'
);
create type public.attachment_kind as enum ('file', 'link');
create type public.attachment_purpose as enum ('reference', 'delivery');
create type public.review_decision as enum ('approved', 'revisions_required');
create type public.request_status as enum ('pending', 'approved', 'rejected', 'cancelled', 'superseded');
create type public.comment_kind as enum ('comment', 'help_request');
create type public.actor_type as enum ('user', 'system', 'assistant');

-- ---------------------------------------------------------------------
-- Identity & team
-- ---------------------------------------------------------------------
-- Directory data: readable by every active user (names on comments etc.)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 2 and 120),
  avatar_path text,
  job_title text,
  specialty text,
  role public.app_role not null default 'member',
  can_review boolean not null default false,          -- optional Reviewer capability
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Private profile data: own row + owner only.
create table public.profile_private (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null,
  phone text,
  work_days smallint[] not null default '{0,1,2,3,4}',  -- 0=Sun … 6=Sat
  weekly_capacity_hours numeric(5,2) not null default 40 check (weekly_capacity_hours between 0 and 120),
  updated_at timestamptz not null default now()
);

-- Owner-issued, single-use, expiring invitations. Only the SHA-256 hash of
-- the token is stored; the raw token exists only in the invite link.
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  full_name text not null,
  role public.app_role not null default 'member',
  can_review boolean not null default false,
  token_hash bytea not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id),
  revoked_at timestamptz,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);
create unique index invitations_one_open_per_email
  on public.invitations (lower(email)) where accepted_at is null and revoked_at is null;
create index invitations_created_by_idx on public.invitations (created_by);
create index invitations_accepted_by_idx on public.invitations (accepted_by);

-- ---------------------------------------------------------------------
-- Clients & projects (no money here: contracts/finance are Phase 03,
-- in owner-only tables, so members cannot read them by construction)
-- ---------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  logo_path text,
  business_category text,
  status public.client_status not null default 'new',
  account_manager_id uuid references public.profiles (id),
  contract_start_date date,
  renewal_date date,
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index clients_name_unique_live on public.clients (lower(name)) where deleted_at is null;
create index clients_account_manager_idx on public.clients (account_manager_id);
create index clients_created_by_idx on public.clients (created_by);
create index clients_renewal_idx on public.clients (renewal_date) where deleted_at is null;

-- Contact & notes: owner + account manager only.
create table public.client_contacts (
  client_id uuid primary key references public.clients (id) on delete cascade,
  contact_person text,
  phone text,
  whatsapp text,
  email text,
  website text,
  social_links jsonb not null default '{}'::jsonb,
  notes text,
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id),
  name text not null,
  status public.project_status not null default 'active',
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_client_idx on public.projects (client_id);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true,
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------
-- Tasks
-- ---------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  title text not null check (length(trim(title)) between 2 and 200),
  client_id uuid not null references public.clients (id),
  project_id uuid references public.projects (id),
  category_id uuid references public.service_categories (id),
  brief text,
  assignee_id uuid not null references public.profiles (id),
  reviewer_id uuid references public.profiles (id),       -- null => owner reviews
  created_by uuid not null references public.profiles (id),
  start_date date,
  due_at timestamptz not null,
  priority public.task_priority not null default 'normal',
  status public.task_status not null default 'todo',
  estimated_hours numeric(6,2) check (estimated_hours is null or estimated_hours > 0),
  actual_hours numeric(6,2) check (actual_hours is null or actual_hours >= 0),
  blocked_reason public.blocked_reason,
  blocked_note text,
  started_at timestamptz,
  submitted_at timestamptz,          -- latest submission
  first_submitted_at timestamptz,    -- punctuality input for scoring
  approved_at timestamptz,
  delivered_at timestamptz,
  completed_at timestamptz,
  version int not null default 1,    -- bumps on material change; invalidates stale requests
  is_demo boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_no_self_review check (reviewer_id is null or reviewer_id <> assignee_id),
  constraint tasks_blocked_has_reason check ((status = 'blocked') = (blocked_reason is not null))
  -- project-belongs-to-client is cross-row: enforced in trigger private.tasks_guard
);
create index tasks_assignee_open_idx on public.tasks (assignee_id, due_at)
  where deleted_at is null and status not in ('approved', 'delivered', 'cancelled');
create index tasks_reviewer_idx on public.tasks (reviewer_id) where reviewer_id is not null;
create index tasks_client_idx on public.tasks (client_id);
create index tasks_project_idx on public.tasks (project_id);
create index tasks_category_idx on public.tasks (category_id);
create index tasks_created_by_idx on public.tasks (created_by);
create index tasks_status_due_idx on public.tasks (status, due_at) where deleted_at is null;

create table public.task_checklist_items (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  body text not null,
  is_done boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index task_checklist_task_idx on public.task_checklist_items (task_id);

create table public.task_dependencies (
  task_id uuid not null references public.tasks (id) on delete cascade,
  depends_on_task_id uuid not null references public.tasks (id) on delete cascade,
  primary key (task_id, depends_on_task_id),
  check (task_id <> depends_on_task_id)
);
create index task_dependencies_dep_idx on public.task_dependencies (depends_on_task_id);

-- One row per "send for review". Holds the review decision = revision history.
create table public.task_submissions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  round int not null,
  submitted_by uuid not null references public.profiles (id),
  note text,
  task_version int not null,
  submitted_at timestamptz not null default now(),
  decision public.review_decision,
  decided_by uuid references public.profiles (id),
  feedback text,
  quality_rating smallint check (quality_rating between 1 and 5),
  decided_at timestamptz,
  unique (task_id, round),
  check ((decision is null) = (decided_at is null)),
  check (decision is distinct from 'revisions_required' or length(coalesce(trim(feedback), '')) > 0),
  check (decided_by is null or decided_by <> submitted_by)   -- no self-approval, ever
);
create unique index task_submissions_one_pending on public.task_submissions (task_id) where decision is null;
create index task_submissions_submitted_by_idx on public.task_submissions (submitted_by);
create index task_submissions_decided_by_idx on public.task_submissions (decided_by);

create table public.task_attachments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  submission_id uuid references public.task_submissions (id),
  kind public.attachment_kind not null,
  purpose public.attachment_purpose not null,
  storage_path text,       -- private bucket 'task-files', served via signed URLs
  url text,
  title text,
  size_bytes bigint,
  mime_type text,
  uploaded_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  check ((kind = 'file') = (storage_path is not null)),
  check ((kind = 'link') = (url is not null)),
  check (url is null or url ~* '^https?://')
);
create index task_attachments_task_idx on public.task_attachments (task_id);
create index task_attachments_submission_idx on public.task_attachments (submission_id);
create index task_attachments_uploaded_by_idx on public.task_attachments (uploaded_by);

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  kind public.comment_kind not null default 'comment',
  body text not null check (length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index task_comments_task_idx on public.task_comments (task_id, created_at);
create index task_comments_author_idx on public.task_comments (author_id);

-- Deadline extension requests (employees cannot change due_at themselves).
create table public.due_date_requests (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  requested_by uuid not null references public.profiles (id),
  current_due_at timestamptz not null,
  requested_due_at timestamptz not null,
  reason text not null check (length(trim(reason)) >= 3),
  excused boolean,                  -- owner: delay not attributable to the employee
  task_version int not null,
  status public.request_status not null default 'pending',
  decided_by uuid references public.profiles (id),
  decision_note text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (requested_due_at > current_due_at)
);
create unique index due_date_requests_one_pending on public.due_date_requests (task_id) where status = 'pending';
create index due_date_requests_requested_by_idx on public.due_date_requests (requested_by);
create index due_date_requests_decided_by_idx on public.due_date_requests (decided_by);

-- Generic approvals for later phases (assistant proposals, quotations…).
-- Phase 01 Approval Center reads submissions + due requests via view approval_queue.
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  subject_table text not null,
  subject_id uuid not null,
  subject_version int not null,
  payload jsonb not null default '{}'::jsonb,
  requested_by uuid references public.profiles (id),
  requested_by_type public.actor_type not null default 'user',
  status public.request_status not null default 'pending',
  decided_by uuid references public.profiles (id),
  decision_note text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index approvals_pending_idx on public.approvals (created_at) where status = 'pending';
create index approvals_subject_idx on public.approvals (subject_table, subject_id);
create index approvals_requested_by_idx on public.approvals (requested_by);
create index approvals_decided_by_idx on public.approvals (decided_by);

-- ---------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  entity_type text,
  entity_id uuid,
  dedupe_key text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index notifications_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;

create table public.notification_preferences (
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  in_app boolean not null default true,
  primary key (user_id, type)
);

-- ---------------------------------------------------------------------
-- Activity log (append-only)
-- ---------------------------------------------------------------------
create table public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id),
  actor_type public.actor_type not null default 'user',
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  task_id uuid,                     -- denormalised for member read access
  before jsonb,
  after jsonb,
  source text not null default 'web',
  created_at timestamptz not null default now()
);
create index activity_logs_entity_idx on public.activity_logs (entity_type, entity_id, created_at desc);
create index activity_logs_task_idx on public.activity_logs (task_id, created_at desc) where task_id is not null;
create index activity_logs_actor_idx on public.activity_logs (actor_id);

-- ---------------------------------------------------------------------
-- Scoring rules (versioned; weights must total 100)
-- ---------------------------------------------------------------------
create table public.scoring_rules (
  id uuid primary key default gen_random_uuid(),
  version int generated always as identity unique,
  w_completion numeric(5,2) not null,
  w_punctuality numeric(5,2) not null,
  w_quality numeric(5,2) not null,
  w_communication numeric(5,2) not null,
  effective_from timestamptz not null default now(),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  check (w_completion >= 0 and w_punctuality >= 0 and w_quality >= 0 and w_communication >= 0),
  check (w_completion + w_punctuality + w_quality + w_communication = 100)
);
create index scoring_rules_created_by_idx on public.scoring_rules (created_by);

create table public.application_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);
create index application_settings_updated_by_idx on public.application_settings (updated_by);

-- =====================================================================
-- Helper functions (private schema, not exposed through the API)
-- =====================================================================

-- Current user id, but only if the account is active. Suspended => null => no access.
create or replace function private.uid() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.id from public.profiles p
  where p.id = (select auth.uid()) and p.status = 'active'
$$;

create or replace function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active' and p.role = 'owner'
  )
$$;

-- Can the current user see this task? owner | assignee | designated reviewer with capability.
create or replace function private.can_access_task(p_task_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tasks t
    join public.profiles p on p.id = (select auth.uid()) and p.status = 'active'
    where t.id = p_task_id
      and (
        p.role = 'owner'
        or (t.deleted_at is null and t.assignee_id = p.id)
        or (t.deleted_at is null and t.reviewer_id = p.id and p.can_review)
      )
  )
$$;

-- Members may read a client only through a task they can see, or as account manager.
create or replace function private.can_access_client(p_client_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select private.is_owner())
    or exists (
      select 1 from public.clients c
      where c.id = p_client_id and c.deleted_at is null
        and c.account_manager_id = (select private.uid())
    )
    or exists (
      select 1 from public.tasks t
      join public.profiles p on p.id = (select private.uid())
      where t.client_id = p_client_id and t.deleted_at is null
        and (t.assignee_id = p.id or (t.reviewer_id = p.id and p.can_review))
    )
$$;

-- Is the current user allowed to review this task?
create or replace function private.can_review_task(p_task_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tasks t
    join public.profiles p on p.id = (select auth.uid()) and p.status = 'active'
    where t.id = p_task_id and t.deleted_at is null
      and t.assignee_id <> p.id
      and (p.role = 'owner' or (t.reviewer_id = p.id and p.can_review))
  )
$$;


-- Overdue is computed, never stored. Mirrors src/lib/domain/task.ts isOverdue().
create or replace function public.task_is_overdue(p_status public.task_status, p_due_at timestamptz, p_now timestamptz default now())
returns boolean language sql immutable as $$
  select p_status not in ('approved', 'delivered', 'cancelled') and p_due_at < p_now
$$;

-- Activity log writer (used by triggers + RPCs). Never stores secrets: callers pass explicit fields.
create or replace function private.log_activity(
  p_action text, p_entity_type text, p_entity_id uuid, p_task_id uuid,
  p_before jsonb default null, p_after jsonb default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activity_logs (actor_id, actor_type, action, entity_type, entity_id, task_id, before, after, source)
  values (
    (select auth.uid()),
    case when (select auth.uid()) is null then 'system'::public.actor_type
         else coalesce(nullif(current_setting('app.actor_type', true), ''), 'user')::public.actor_type end,
    p_action, p_entity_type, p_entity_id, p_task_id, p_before, p_after,
    coalesce(nullif(current_setting('app.source', true), ''), 'web')
  );
end $$;

-- Notification writer with preference check + idempotency.
create or replace function private.notify(
  p_user_id uuid, p_type text, p_title text, p_body text,
  p_entity_type text, p_entity_id uuid, p_dedupe_key text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_user_id is null then return; end if;
  if exists (select 1 from public.notification_preferences np
             where np.user_id = p_user_id and np.type = p_type and not np.in_app) then
    return;
  end if;
  insert into public.notifications (user_id, type, title, body, entity_type, entity_id, dedupe_key)
  values (p_user_id, p_type, p_title, p_body, p_entity_type, p_entity_id, p_dedupe_key)
  on conflict (user_id, dedupe_key) do nothing;
end $$;

create or replace function private.notify_owners(
  p_type text, p_title text, p_body text, p_entity_type text, p_entity_id uuid, p_dedupe_key text
) returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select id from public.profiles where role = 'owner' and status = 'active' loop
    perform private.notify(r.id, p_type, p_title, p_body, p_entity_type, p_entity_id, p_dedupe_key);
  end loop;
end $$;

-- =====================================================================
-- Triggers
-- =====================================================================
create or replace function private.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

create trigger profiles_touch before update on public.profiles for each row execute function private.touch_updated_at();
create trigger profile_private_touch before update on public.profile_private for each row execute function private.touch_updated_at();
create trigger clients_touch before update on public.clients for each row execute function private.touch_updated_at();
create trigger client_contacts_touch before update on public.client_contacts for each row execute function private.touch_updated_at();
create trigger projects_touch before update on public.projects for each row execute function private.touch_updated_at();
create trigger tasks_touch before update on public.tasks for each row execute function private.touch_updated_at();

-- Task integrity: project belongs to client; transitions valid; material changes bump version.
create or replace function private.tasks_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_ok boolean;
begin
  if new.project_id is not null and not exists (
    select 1 from public.projects pr where pr.id = new.project_id and pr.client_id = new.client_id
  ) then
    raise exception 'project does not belong to client' using errcode = '23514';
  end if;

  if not exists (select 1 from public.profiles p where p.id = new.assignee_id and p.status = 'active') then
    raise exception 'assignee is not an active user' using errcode = '23514';
  end if;

  if new.reviewer_id is not null and not exists (
    select 1 from public.profiles p where p.id = new.reviewer_id and p.status = 'active'
      and (p.role = 'owner' or p.can_review)
  ) then
    raise exception 'reviewer lacks review capability' using errcode = '23514';
  end if;

  if tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      -- Allowed graph (same as src/lib/domain/task.ts TRANSITIONS; actor checks live in the RPCs)
      v_ok := (old.status, new.status) in (
        ('todo','in_progress'), ('todo','blocked'), ('todo','cancelled'),
        ('in_progress','in_review'), ('in_progress','blocked'), ('in_progress','cancelled'),
        ('in_review','approved'), ('in_review','revisions_required'), ('in_review','cancelled'),
        ('revisions_required','in_progress'), ('revisions_required','in_review'), ('revisions_required','cancelled'),
        ('approved','delivered'), ('approved','revisions_required'),
        ('blocked','in_progress'), ('blocked','todo'), ('blocked','cancelled'),
        ('cancelled','todo')
      );
      if not v_ok then
        raise exception 'invalid status transition % -> %', old.status, new.status using errcode = '23514';
      end if;
      if new.status <> 'blocked' then
        new.blocked_reason := null; new.blocked_note := null;
      end if;
      if new.status in ('delivered') then new.completed_at := coalesce(new.completed_at, now()); end if;
      if new.status in ('cancelled', 'todo') then new.completed_at := null; end if;
    end if;

    if (new.due_at, new.assignee_id, new.reviewer_id, new.client_id, new.title, coalesce(new.brief, ''))
       is distinct from (old.due_at, old.assignee_id, old.reviewer_id, old.client_id, old.title, coalesce(old.brief, '')) then
      new.version := old.version + 1;
    end if;
  end if;
  return new;
end $$;

create trigger tasks_guard before insert or update on public.tasks
  for each row execute function private.tasks_guard();

-- Task audit + notifications for assignment / due-date changes.
create or replace function private.tasks_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity('task.created', 'task', new.id, new.id, null,
      jsonb_build_object('title', new.title, 'assignee_id', new.assignee_id, 'due_at', new.due_at,
                         'status', new.status, 'client_id', new.client_id));
    perform private.notify(new.assignee_id, 'task_assigned', 'مهمة جديدة: ' || new.title, null,
      'task', new.id, 'task_assigned:' || new.id || ':' || new.assignee_id);
    return new;
  end if;

  if new.assignee_id is distinct from old.assignee_id then
    perform private.log_activity('task.reassigned', 'task', new.id, new.id,
      jsonb_build_object('assignee_id', old.assignee_id), jsonb_build_object('assignee_id', new.assignee_id));
    perform private.notify(new.assignee_id, 'task_assigned', 'مهمة جديدة: ' || new.title, null,
      'task', new.id, 'task_assigned:' || new.id || ':' || new.assignee_id);
  end if;
  if new.due_at is distinct from old.due_at then
    perform private.log_activity('task.due_changed', 'task', new.id, new.id,
      jsonb_build_object('due_at', old.due_at), jsonb_build_object('due_at', new.due_at));
    -- Pending requests made against the old version are no longer valid.
    update public.due_date_requests set status = 'superseded'
      where task_id = new.id and status = 'pending' and task_version < new.version;
  end if;
  if new.status is distinct from old.status then
    perform private.log_activity('task.status_changed', 'task', new.id, new.id,
      jsonb_build_object('status', old.status), jsonb_build_object('status', new.status));
  end if;
  if (new.title, coalesce(new.brief,''), new.priority, new.client_id, new.reviewer_id, new.deleted_at)
     is distinct from (old.title, coalesce(old.brief,''), old.priority, old.client_id, old.reviewer_id, old.deleted_at) then
    perform private.log_activity(
      case when new.deleted_at is not null and old.deleted_at is null then 'task.deleted'
           when new.deleted_at is null and old.deleted_at is not null then 'task.restored'
           else 'task.updated' end,
      'task', new.id, new.id,
      jsonb_build_object('title', old.title, 'priority', old.priority, 'client_id', old.client_id,
                         'reviewer_id', old.reviewer_id, 'deleted_at', old.deleted_at),
      jsonb_build_object('title', new.title, 'priority', new.priority, 'client_id', new.client_id,
                         'reviewer_id', new.reviewer_id, 'deleted_at', new.deleted_at));
  end if;
  return new;
end $$;

create trigger tasks_audit after insert or update on public.tasks
  for each row execute function private.tasks_audit();

-- Generic audit for clients / profiles (role & permission changes are critical).
create or replace function private.row_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_before jsonb; v_after jsonb; k text; v_diff_b jsonb := '{}'; v_diff_a jsonb := '{}';
begin
  if tg_op = 'INSERT' then
    perform private.log_activity(tg_table_name || '.created', tg_table_name, new.id, null, null, to_jsonb(new));
    return new;
  end if;
  v_before := to_jsonb(old); v_after := to_jsonb(new);
  for k in select jsonb_object_keys(v_after) loop
    if k <> 'updated_at' and v_before -> k is distinct from v_after -> k then
      v_diff_b := v_diff_b || jsonb_build_object(k, v_before -> k);
      v_diff_a := v_diff_a || jsonb_build_object(k, v_after -> k);
    end if;
  end loop;
  if v_diff_a <> '{}'::jsonb then
    perform private.log_activity(tg_table_name || '.updated', tg_table_name, new.id, null, v_diff_b, v_diff_a);
  end if;
  return new;
end $$;

create trigger clients_audit after insert or update on public.clients for each row execute function private.row_audit();
create trigger profiles_audit after insert or update on public.profiles for each row execute function private.row_audit();

-- Members may not change their own role, review capability or status.
create or replace function private.profiles_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not (select private.is_owner()) then
    if (new.role, new.can_review, new.status) is distinct from (old.role, old.can_review, old.status) then
      raise exception 'only the owner can change roles or account status' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function private.profiles_guard();

-- Scoring weight changes are audited.
create or replace function private.scoring_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.log_activity('scoring_rules.created', 'scoring_rules', new.id, null, null, to_jsonb(new));
  return new;
end $$;
create trigger scoring_rules_audit after insert on public.scoring_rules for each row execute function private.scoring_audit();

-- Activity log is append-only for everyone except the database owner/migrations.
create or replace function private.deny_mutation() returns trigger
language plpgsql as $$ begin raise exception 'activity_logs is append-only' using errcode = '42501'; end $$;
create trigger activity_logs_immutable before update or delete on public.activity_logs
  for each row execute function private.deny_mutation();

-- =====================================================================
-- Workflow RPCs (the only way members change task state)
-- =====================================================================

create or replace function public.start_task(p_task_id uuid) returns public.tasks
language plpgsql security definer set search_path = '' as $$
declare t public.tasks; me uuid := (select private.uid());
begin
  select * into t from public.tasks where id = p_task_id and deleted_at is null for update;
  if not found or not (t.assignee_id = me or (select private.is_owner())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if t.status not in ('todo', 'revisions_required', 'blocked') then
    raise exception 'task cannot be started from %', t.status using errcode = '23514';
  end if;
  update public.tasks set status = 'in_progress', started_at = coalesce(started_at, now())
    where id = p_task_id returning * into t;
  return t;
end $$;

create or replace function public.submit_task(p_task_id uuid, p_note text default null) returns public.task_submissions
language plpgsql security definer set search_path = '' as $$
declare t public.tasks; s public.task_submissions; me uuid := (select private.uid()); v_round int;
begin
  select * into t from public.tasks where id = p_task_id and deleted_at is null for update;
  if not found or not (t.assignee_id = me or (select private.is_owner())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if t.status not in ('in_progress', 'revisions_required') then
    raise exception 'task cannot be submitted from %', t.status using errcode = '23514';
  end if;
  if not exists (select 1 from public.task_attachments a
                 where a.task_id = p_task_id and a.purpose = 'delivery' and a.submission_id is null) then
    raise exception 'add at least one delivery file or link before submitting' using errcode = '23514';
  end if;

  select coalesce(max(round), 0) + 1 into v_round from public.task_submissions where task_id = p_task_id;
  insert into public.task_submissions (task_id, round, submitted_by, note, task_version)
    values (p_task_id, v_round, me, p_note, t.version) returning * into s;
  update public.task_attachments set submission_id = s.id
    where task_id = p_task_id and purpose = 'delivery' and submission_id is null;
  update public.tasks set status = 'in_review', submitted_at = now(),
         first_submitted_at = coalesce(first_submitted_at, now())
    where id = p_task_id;

  perform private.log_activity('task.submitted', 'task_submission', s.id, p_task_id, null,
    jsonb_build_object('round', v_round));
  if t.reviewer_id is not null then
    perform private.notify(t.reviewer_id, 'task_submitted', 'تسليم جديد للمراجعة: ' || t.title, null,
      'task', t.id, 'task_submitted:' || s.id);
  end if;
  perform private.notify_owners('task_submitted', 'تسليم جديد للمراجعة: ' || t.title, null,
    'task', t.id, 'task_submitted:' || s.id);
  return s;
end $$;

create or replace function public.review_task(
  p_task_id uuid, p_decision public.review_decision, p_feedback text default null, p_quality smallint default null
) returns public.task_submissions
language plpgsql security definer set search_path = '' as $$
declare t public.tasks; s public.task_submissions; me uuid := (select private.uid());
begin
  if not (select private.can_review_task(p_task_id)) then
    raise exception 'not allowed to review this task' using errcode = '42501';
  end if;
  select * into t from public.tasks where id = p_task_id for update;
  select * into s from public.task_submissions where task_id = p_task_id and decision is null for update;
  if not found or t.status <> 'in_review' then
    raise exception 'no pending submission' using errcode = '23514';
  end if;
  if s.submitted_by = me then
    raise exception 'cannot review own submission' using errcode = '42501';
  end if;
  -- Note: the reviewer always sees the task as it is now; s.task_version records what was
  -- submitted against so the history shows whether the brief changed after submission.

  update public.task_submissions
    set decision = p_decision, decided_by = me, feedback = p_feedback,
        quality_rating = p_quality, decided_at = now()
    where id = s.id returning * into s;
  update public.tasks
    set status = case when p_decision = 'approved' then 'approved'::public.task_status
                      else 'revisions_required'::public.task_status end,
        approved_at = case when p_decision = 'approved' then now() else approved_at end
    where id = p_task_id;

  perform private.log_activity(
    case when p_decision = 'approved' then 'task.approved' else 'task.revisions_requested' end,
    'task_submission', s.id, p_task_id, null,
    jsonb_build_object('round', s.round, 'quality_rating', p_quality));
  perform private.notify(t.assignee_id,
    case when p_decision = 'approved' then 'task_approved' else 'task_revisions' end,
    case when p_decision = 'approved' then 'تم اعتماد: ' else 'مطلوب تعديلات: ' end || t.title,
    p_feedback, 'task', t.id, 'task_reviewed:' || s.id);
  return s;
end $$;

create or replace function public.mark_task_delivered(p_task_id uuid) returns public.tasks
language plpgsql security definer set search_path = '' as $$
declare t public.tasks;
begin
  if not (select private.can_review_task(p_task_id)) and not (select private.is_owner()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.tasks set status = 'delivered', delivered_at = now()
    where id = p_task_id and status = 'approved' returning * into t;
  if not found then raise exception 'task is not approved' using errcode = '23514'; end if;
  return t;
end $$;

create or replace function public.block_task(p_task_id uuid, p_reason public.blocked_reason, p_note text default null)
returns public.tasks language plpgsql security definer set search_path = '' as $$
declare t public.tasks; me uuid := (select private.uid());
begin
  select * into t from public.tasks where id = p_task_id and deleted_at is null for update;
  if not found or not (t.assignee_id = me or (select private.is_owner())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_reason = 'other' and length(coalesce(trim(p_note), '')) = 0 then
    raise exception 'note required for reason other' using errcode = '23514';
  end if;
  -- Blocking never moves the deadline (spec §08).
  update public.tasks set status = 'blocked', blocked_reason = p_reason, blocked_note = p_note
    where id = p_task_id returning * into t;
  perform private.notify_owners('task_blocked', 'مهمة متوقفة: ' || t.title, p_note, 'task', t.id,
    'task_blocked:' || t.id || ':' || extract(epoch from now())::bigint);
  return t;
end $$;

create or replace function public.request_due_date_change(p_task_id uuid, p_requested_due_at timestamptz, p_reason text)
returns public.due_date_requests language plpgsql security definer set search_path = '' as $$
declare t public.tasks; r public.due_date_requests; me uuid := (select private.uid());
begin
  select * into t from public.tasks where id = p_task_id and deleted_at is null;
  if not found or t.assignee_id <> me then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.due_date_requests (task_id, requested_by, current_due_at, requested_due_at, reason, task_version)
    values (p_task_id, me, t.due_at, p_requested_due_at, p_reason, t.version) returning * into r;
  perform private.log_activity('due_request.created', 'due_date_request', r.id, p_task_id, null,
    jsonb_build_object('requested_due_at', p_requested_due_at));
  perform private.notify_owners('due_request', 'طلب تمديد: ' || t.title, p_reason, 'task', t.id,
    'due_request:' || r.id);
  return r;
end $$;

create or replace function public.decide_due_date_request(
  p_request_id uuid, p_approve boolean, p_excused boolean default false, p_note text default null
) returns public.due_date_requests language plpgsql security definer set search_path = '' as $$
declare r public.due_date_requests; t public.tasks;
begin
  if not (select private.is_owner()) then raise exception 'not allowed' using errcode = '42501'; end if;
  select * into r from public.due_date_requests where id = p_request_id and status = 'pending' for update;
  if not found then raise exception 'request is not pending' using errcode = '23514'; end if;
  select * into t from public.tasks where id = r.task_id for update;
  if t.version <> r.task_version then
    update public.due_date_requests set status = 'superseded' where id = r.id;
    raise exception 'task changed since request; request superseded' using errcode = '40001';
  end if;

  update public.due_date_requests
    set status = case when p_approve then 'approved'::public.request_status else 'rejected'::public.request_status end,
        excused = case when p_approve then p_excused else null end,
        decided_by = (select private.uid()), decision_note = p_note, decided_at = now()
    where id = r.id returning * into r;
  if p_approve then
    update public.tasks set due_at = r.requested_due_at where id = r.task_id;
  end if;
  perform private.log_activity(case when p_approve then 'due_request.approved' else 'due_request.rejected' end,
    'due_date_request', r.id, r.task_id, null, jsonb_build_object('excused', r.excused, 'note', p_note));
  perform private.notify(r.requested_by, 'due_request_decided',
    case when p_approve then 'تمت الموافقة على تمديد: ' else 'تم رفض تمديد: ' end || t.title,
    p_note, 'task', t.id, 'due_request_decided:' || r.id);
  return r;
end $$;

-- Scheduled (pg_cron, every 15 min): overdue + due-soon alerts. Idempotent via dedupe keys.
create or replace function public.run_task_alerts(p_now timestamptz default now()) returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in
    select t.id, t.title, t.assignee_id, t.due_at, t.status from public.tasks t
    where t.deleted_at is null and t.status not in ('approved', 'delivered', 'cancelled')
      and t.due_at < p_now + interval '24 hours'
  loop
    if public.task_is_overdue(r.status, r.due_at, p_now) then
      perform private.notify(r.assignee_id, 'task_overdue', 'مهمة متأخرة: ' || r.title, null, 'task', r.id,
        'task_overdue:' || r.id || ':' || extract(epoch from r.due_at)::bigint);
      perform private.notify_owners('task_overdue', 'مهمة متأخرة: ' || r.title, null, 'task', r.id,
        'task_overdue:' || r.id || ':' || extract(epoch from r.due_at)::bigint);
    else
      perform private.notify(r.assignee_id, 'task_due_soon', 'موعد قريب: ' || r.title, null, 'task', r.id,
        'task_due_soon:' || r.id || ':' || extract(epoch from r.due_at)::bigint);
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Safely remove DEMO data only (owner). Real rows are untouched by construction (is_demo = false).
create or replace function public.purge_demo_data() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (select private.is_owner()) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from public.tasks where is_demo;
  delete from public.projects where is_demo;
  delete from public.client_contacts where client_id in (select id from public.clients where is_demo);
  delete from public.clients where is_demo;
  perform private.log_activity('demo.purged', 'system', gen_random_uuid(), null, null, null);
end $$;

-- Private helpers: only the RLS helper predicates are callable by signed-in users.
revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.uid(), private.is_owner(), private.can_access_task(uuid),
  private.can_access_client(uuid), private.can_review_task(uuid) to authenticated;

revoke execute on function public.run_task_alerts(timestamptz) from public, anon, authenticated;
-- Supabase grants EXECUTE on public functions to anon by default; tighten every RPC.
revoke execute on function public.start_task(uuid), public.submit_task(uuid, text),
  public.review_task(uuid, public.review_decision, text, smallint), public.mark_task_delivered(uuid),
  public.block_task(uuid, public.blocked_reason, text),
  public.request_due_date_change(uuid, timestamptz, text),
  public.decide_due_date_request(uuid, boolean, boolean, text), public.purge_demo_data() from public, anon;
grant execute on function public.start_task(uuid), public.submit_task(uuid, text),
  public.review_task(uuid, public.review_decision, text, smallint), public.mark_task_delivered(uuid),
  public.block_task(uuid, public.blocked_reason, text),
  public.request_due_date_change(uuid, timestamptz, text),
  public.decide_due_date_request(uuid, boolean, boolean, text), public.purge_demo_data() to authenticated;

-- =====================================================================
-- Views (security_invoker => underlying RLS applies)
-- =====================================================================
create view public.task_board with (security_invoker = true) as
  select t.*, public.task_is_overdue(t.status, t.due_at) as is_overdue,
         c.name as client_name, a.full_name as assignee_name
  from public.tasks t
  join public.clients c on c.id = t.client_id
  join public.profiles a on a.id = t.assignee_id
  where t.deleted_at is null;

create view public.approval_queue with (security_invoker = true) as
  select 'task_submission'::text as kind, s.id, s.task_id, s.submitted_by as requested_by,
         s.submitted_at as requested_at, jsonb_build_object('round', s.round, 'note', s.note) as details
  from public.task_submissions s where s.decision is null
  union all
  select 'due_date_request', r.id, r.task_id, r.requested_by, r.created_at,
         jsonb_build_object('current_due_at', r.current_due_at, 'requested_due_at', r.requested_due_at, 'reason', r.reason)
  from public.due_date_requests r where r.status = 'pending'
  union all
  select a.kind, a.id, null, a.requested_by, a.created_at, a.payload
  from public.approvals a where a.status = 'pending';

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.invitations enable row level security;
alter table public.clients enable row level security;
alter table public.client_contacts enable row level security;
alter table public.projects enable row level security;
alter table public.service_categories enable row level security;
alter table public.tasks enable row level security;
alter table public.task_checklist_items enable row level security;
alter table public.task_dependencies enable row level security;
alter table public.task_submissions enable row level security;
alter table public.task_attachments enable row level security;
alter table public.task_comments enable row level security;
alter table public.due_date_requests enable row level security;
alter table public.approvals enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.activity_logs enable row level security;
alter table public.scoring_rules enable row level security;
alter table public.application_settings enable row level security;

-- profiles: directory readable by active users; self-edit of own name/avatar; owner manages all.
create policy profiles_read on public.profiles for select to authenticated
  using ((select private.uid()) is not null);
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = (select private.uid())) with check (id = (select private.uid()));
create policy profiles_owner_all on public.profiles for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy profile_private_self on public.profile_private for select to authenticated
  using (profile_id = (select private.uid()) or (select private.is_owner()));
create policy profile_private_owner on public.profile_private for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy invitations_owner on public.invitations for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy clients_read on public.clients for select to authenticated
  using ((select private.is_owner()) or (deleted_at is null and (select private.can_access_client(id))));
create policy clients_owner_write on public.clients for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy client_contacts_read on public.client_contacts for select to authenticated
  using ((select private.is_owner()) or exists (
    select 1 from public.clients c where c.id = client_id and c.account_manager_id = (select private.uid())));
create policy client_contacts_owner on public.client_contacts for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy projects_read on public.projects for select to authenticated
  using ((select private.is_owner()) or (deleted_at is null and (select private.can_access_client(client_id))));
create policy projects_owner on public.projects for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy categories_read on public.service_categories for select to authenticated
  using ((select private.uid()) is not null);
create policy categories_owner on public.service_categories for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

-- tasks: members read only their own (assignee) or those they review; no direct writes.
create policy tasks_read on public.tasks for select to authenticated
  using ((select private.is_owner())
         or (deleted_at is null and assignee_id = (select private.uid()))
         or (deleted_at is null and reviewer_id = (select private.uid())
             and (select private.can_review_task(id))));
create policy tasks_owner_write on public.tasks for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy checklist_read on public.task_checklist_items for select to authenticated
  using ((select private.can_access_task(task_id)));
-- Assignee may tick items (only is_done changes are meaningful; owner manages items).
create policy checklist_assignee_update on public.task_checklist_items for update to authenticated
  using ((select private.can_access_task(task_id))) with check ((select private.can_access_task(task_id)));
create policy checklist_owner on public.task_checklist_items for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy deps_read on public.task_dependencies for select to authenticated
  using ((select private.can_access_task(task_id)));
create policy deps_owner on public.task_dependencies for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy submissions_read on public.task_submissions for select to authenticated
  using ((select private.can_access_task(task_id)));
-- writes only through submit_task / review_task (SECURITY DEFINER)

create policy attachments_read on public.task_attachments for select to authenticated
  using ((select private.can_access_task(task_id)));
create policy attachments_insert on public.task_attachments for insert to authenticated
  with check ((select private.can_access_task(task_id)) and uploaded_by = (select private.uid())
              and submission_id is null);
create policy attachments_delete_own_unsubmitted on public.task_attachments for delete to authenticated
  using (uploaded_by = (select private.uid()) and submission_id is null);
create policy attachments_owner on public.task_attachments for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy comments_read on public.task_comments for select to authenticated
  using ((select private.can_access_task(task_id)));
create policy comments_insert on public.task_comments for insert to authenticated
  with check ((select private.can_access_task(task_id)) and author_id = (select private.uid()));
create policy comments_edit_own on public.task_comments for update to authenticated
  using (author_id = (select private.uid())) with check (author_id = (select private.uid()));

create policy due_requests_read on public.due_date_requests for select to authenticated
  using ((select private.is_owner()) or requested_by = (select private.uid()));

create policy approvals_owner on public.approvals for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy notifications_own on public.notifications for select to authenticated
  using (user_id = (select private.uid()));
create policy notifications_mark_read on public.notifications for update to authenticated
  using (user_id = (select private.uid())) with check (user_id = (select private.uid()));

create policy notif_prefs_own on public.notification_preferences for all to authenticated
  using (user_id = (select private.uid())) with check (user_id = (select private.uid()));

-- Activity log: owner reads all; members read entries for tasks they can access. Nobody writes directly.
create policy activity_read on public.activity_logs for select to authenticated
  using ((select private.is_owner()) or (task_id is not null and (select private.can_access_task(task_id))));

-- Scoring rules: everyone reads the public rules; only owner creates new versions (no update/delete).
create policy scoring_read on public.scoring_rules for select to authenticated
  using ((select private.uid()) is not null);
create policy scoring_owner_insert on public.scoring_rules for insert to authenticated
  with check ((select private.is_owner()));

create policy settings_owner on public.application_settings for all to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

-- Column-level hardening: members can only flip is_done / read_at / own comment body.
revoke update on public.task_checklist_items from authenticated;
grant update (is_done) on public.task_checklist_items to authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke update on public.task_comments from authenticated;
grant update (body, edited_at) on public.task_comments to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_path, job_title, specialty, role, can_review, status) on public.profiles to authenticated;
revoke insert, update, delete on public.activity_logs from authenticated, anon;
revoke all on all tables in schema public from anon;

-- Defaults
insert into public.scoring_rules (w_completion, w_punctuality, w_quality, w_communication)
values (35, 30, 25, 10);
insert into public.application_settings (key, value) values
  ('vat_rate', '"0.15"'::jsonb),
  ('timezone', '"Asia/Riyadh"'::jsonb),
  ('currency', '"SAR"'::jsonb),
  ('renewal_alert_days', '[30, 14, 7, 0]'::jsonb);
insert into public.service_categories (name, sort_order) values
  ('إدارة منصات التواصل', 1), ('صناعة المحتوى', 2), ('تصميم جرافيكي', 3), ('تصوير', 4),
  ('مونتاج فيديو', 5), ('حملات إعلانية', 6), ('تطوير مواقع', 7), ('SEO', 8), ('أخرى', 99);

-- ===== 20261205000200_storage.sql =====
-- Private bucket for task files. Never public: files are served via short-lived signed URLs
-- created server-side after an access check. Object path convention:
--   task-files/{task_id}/{random_uuid}-{sanitised_filename}
insert into storage.buckets (id, name, public, file_size_limit)
values ('task-files', 'task-files', false, 52428800)   -- 50 MB per file (owner-adjustable)
on conflict (id) do nothing;

create policy task_files_read on storage.objects for select to authenticated
  using (bucket_id = 'task-files'
         and (select private.can_access_task(((storage.foldername(name))[1])::uuid)));

create policy task_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'task-files'
              and (select private.can_access_task(((storage.foldername(name))[1])::uuid)));

-- Only the owner deletes files (members remove the attachment row before submission;
-- orphan objects are cleaned by a scheduled job, see DEVELOPMENT_PLAN.md).
create policy task_files_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'task-files' and (select private.is_owner()));

-- ===== 20261206000100_phase01_additions.sql =====
-- Phase 01 additions: comment notifications, owner helpers.

-- Notify the right people when someone comments or asks for help.
create or replace function private.task_comments_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t public.tasks; v_author text;
begin
  select * into t from public.tasks where id = new.task_id;
  select full_name into v_author from public.profiles where id = new.author_id;
  if new.kind = 'help_request' then
    perform private.notify_owners('help_request', 'طلب مساعدة: ' || t.title,
      v_author || ': ' || left(new.body, 140), 'task', t.id, 'help_request:' || new.id);
  elsif new.author_id = t.assignee_id then
    if t.reviewer_id is not null then
      perform private.notify(t.reviewer_id, 'task_comment', 'تعليق جديد: ' || t.title,
        v_author || ': ' || left(new.body, 140), 'task', t.id, 'task_comment:' || new.id);
    end if;
    perform private.notify_owners('task_comment', 'تعليق جديد: ' || t.title,
      v_author || ': ' || left(new.body, 140), 'task', t.id, 'task_comment:' || new.id);
  else
    perform private.notify(t.assignee_id, 'task_comment', 'تعليق جديد: ' || t.title,
      v_author || ': ' || left(new.body, 140), 'task', t.id, 'task_comment:' || new.id);
  end if;
  perform private.log_activity(
    case when new.kind = 'help_request' then 'task.help_requested' else 'task.commented' end,
    'task_comment', new.id, new.task_id, null, null);
  return new;
end $$;

create trigger task_comments_notify after insert on public.task_comments
  for each row execute function private.task_comments_notify();

-- Attachment audit (uploads are part of the delivery trail).
create or replace function private.task_attachments_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity('attachment.added', 'task_attachment', new.id, new.task_id, null,
      jsonb_build_object('kind', new.kind, 'purpose', new.purpose, 'title', new.title));
    return new;
  end if;
  perform private.log_activity('attachment.removed', 'task_attachment', old.id, old.task_id,
    jsonb_build_object('kind', old.kind, 'purpose', old.purpose, 'title', old.title), null);
  return old;
end $$;
create trigger task_attachments_audit after insert or delete on public.task_attachments
  for each row execute function private.task_attachments_audit();

-- mark_task_delivered: the person who submitted must not be the one closing it.
create or replace function public.mark_task_delivered(p_task_id uuid) returns public.tasks
language plpgsql security definer set search_path = '' as $$
declare t public.tasks;
begin
  if not (select private.can_review_task(p_task_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.tasks set status = 'delivered', delivered_at = now()
    where id = p_task_id and status = 'approved' returning * into t;
  if not found then raise exception 'task is not approved' using errcode = '23514'; end if;
  return t;
end $$;

-- Mark all of the caller's notifications as read in one call.
create or replace function public.mark_all_notifications_read() returns int
language sql security definer set search_path = '' as $$
  with u as (
    update public.notifications set read_at = now()
    where user_id = (select private.uid()) and read_at is null
    returning 1
  ) select count(*)::int from u
$$;
revoke execute on function public.mark_all_notifications_read() from public, anon;
grant execute on function public.mark_all_notifications_read() to authenticated;

-- Owner-only: create the DEMO dataset (one client, one project, four tasks).
-- Everything is is_demo = true and removed by purge_demo_data(). No real data.
-- Contract value (2,000 SAR/month) and the demo invoice belong to Phase 03 finance tables.
create or replace function public.seed_demo_data() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select private.uid());
  v_assignee uuid;
  v_client uuid;
  v_project uuid;
begin
  if not (select private.is_owner()) then raise exception 'not allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.clients where is_demo and deleted_at is null) then
    raise exception 'demo data already exists' using errcode = '23505';
  end if;
  select p.id into v_assignee from public.profiles p
    where p.role = 'member' and p.status = 'active' order by p.created_at limit 1;
  v_assignee := coalesce(v_assignee, me);

  insert into public.clients (name, business_category, status, contract_start_date, renewal_date, is_demo, created_by)
    values ('مطعم المثال', 'مطعم', 'active', date '2026-11-01', date '2027-02-01', true, me)
    returning id into v_client;
  insert into public.client_contacts (client_id, contact_person, notes)
    values (v_client, 'جهة اتصال تجريبية', 'DEMO — بيانات تجريبية، ليست عميلًا حقيقيًا.');
  insert into public.projects (client_id, name, is_demo)
    values (v_client, 'إدارة حسابات التواصل (DEMO)', true) returning id into v_project;

  insert into public.tasks (title, client_id, project_id, assignee_id, created_by, due_at, priority, brief, is_demo) values
    ('تصميم 3 منشورات لعرض نهاية الأسبوع', v_client, v_project, v_assignee, me, now() + interval '1 day', 'high',
     'DEMO: ثلاثة تصاميم بمقاس 1080×1350 بهوية المطعم.', true),
    ('كتابة محتوى أسبوع كامل', v_client, v_project, v_assignee, me, now() + interval '3 days', 'normal',
     'DEMO: 7 منشورات مع الهاشتاقات.', true),
    ('مونتاج ريلز افتتاح الفرع', v_client, v_project, v_assignee, me, now() - interval '4 hours', 'urgent',
     'DEMO: مهمة متأخرة لاختبار التنبيهات.', true),
    ('تقرير أداء الشهر', v_client, v_project, v_assignee, me, now() + interval '7 days', 'low',
     'DEMO: ملخص الوصول والتفاعل.', true);

  perform private.log_activity('demo.seeded', 'system', v_client, null, null, null);
  return v_client;
end $$;
revoke execute on function public.seed_demo_data() from public, anon;
grant execute on function public.seed_demo_data() to authenticated;

-- ===== 20261206000200_mfa_enforcement.sql =====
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

-- Scheduled alerts (requires the pg_cron extension: Database > Extensions > pg_cron).
create extension if not exists pg_cron;
select cron.schedule('task-alerts', '*/15 * * * *', $$select public.run_task_alerts()$$);
