-- RLS + workflow tests. Runs as real Postgres roles (authenticated / anon) with a
-- Supabase-style JWT claim, so policies are exercised exactly as through the API.
-- Every check prints PASS or raises (ON_ERROR_STOP makes the run fail).
\set QUIET on
\pset tuples_only on
\pset format unaligned
set client_min_messages = warning;

create schema tests;
grant usage on schema tests to authenticated, anon;

create function tests.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;
grant execute on function tests.ok(boolean, text) to authenticated, anon;

-- Expect a statement to be rejected (any error).
create function tests.denied(stmt text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'PASS: % (rejected: %)', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % (statement was allowed)', label;
end $$;
grant execute on function tests.denied(text, text) to authenticated, anon;

create function tests.act_as(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, false);
end $$;
grant execute on function tests.act_as(uuid) to authenticated, anon, postgres;

set client_min_messages = notice;

-- ---------------- fixtures (as postgres = service role equivalent) ----------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'owner@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'alaa@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'basma@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'reviewer@example.test'),
  ('00000000-0000-0000-0000-00000000000e', 'suspended@example.test');

insert into public.profiles (id, full_name, role, can_review, status) values
  ('00000000-0000-0000-0000-00000000000a', 'Owner Test', 'owner', true, 'active'),
  ('00000000-0000-0000-0000-00000000000b', 'Member A', 'member', false, 'active'),
  ('00000000-0000-0000-0000-00000000000c', 'Member B', 'member', false, 'active'),
  ('00000000-0000-0000-0000-00000000000d', 'Reviewer R', 'member', true, 'active'),
  ('00000000-0000-0000-0000-00000000000e', 'Suspended S', 'member', false, 'active');

insert into public.profile_private (profile_id, email, phone) values
  ('00000000-0000-0000-0000-00000000000a', 'owner@example.test', '+966500000000'),
  ('00000000-0000-0000-0000-00000000000b', 'alaa@example.test', '+966500000001'),
  ('00000000-0000-0000-0000-00000000000c', 'basma@example.test', '+966500000002');

insert into public.clients (id, name, status, is_demo) values
  ('10000000-0000-0000-0000-000000000001', 'مطعم المثال (DEMO)', 'active', true),
  ('10000000-0000-0000-0000-000000000002', 'Real Client X', 'active', false);
insert into public.client_contacts (client_id, phone, notes) values
  ('10000000-0000-0000-0000-000000000001', '+966511111111', 'secret notes');

insert into public.tasks (id, title, client_id, assignee_id, reviewer_id, created_by, due_at, is_demo) values
  ('20000000-0000-0000-0000-000000000001', 'تصميم منشورات الشهر', '10000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000d',
   '00000000-0000-0000-0000-00000000000a', now() + interval '2 days', true),
  ('20000000-0000-0000-0000-000000000002', 'B task on real client', '10000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-00000000000c', null,
   '00000000-0000-0000-0000-00000000000a', now() + interval '2 days', false),
  ('20000000-0000-0000-0000-000000000003', 'إعداد حملة إعلانية', '10000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-00000000000b', null,
   '00000000-0000-0000-0000-00000000000a', now() - interval '1 day', true);

update public.profiles set status = 'suspended' where id = '00000000-0000-0000-0000-00000000000e';

-- ---------------- as anon ----------------
set role anon;
select tests.act_as(null);
select tests.denied('select count(*) from public.tasks', 'anon cannot read tasks');
select tests.denied('select count(*) from public.clients', 'anon cannot read clients');
reset role;

-- ---------------- as Member A ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000b');

select tests.ok((select count(*) from public.tasks) = 2, 'AC7 member sees only own tasks (2)');
select tests.ok(not exists (select 1 from public.tasks where id = '20000000-0000-0000-0000-000000000002'),
  'AC7 member cannot see colleague task by id');
select tests.ok((select count(*) from public.clients) = 1, 'member sees only clients linked to own tasks');
select tests.ok((select count(*) from public.client_contacts) = 0, 'AC8 member cannot read client contacts/notes');
select tests.ok((select count(*) from public.profile_private) = 1, 'member reads only own private profile');
select tests.ok((select count(*) from public.application_settings) = 0, 'AC8 member cannot read settings (VAT etc.)');

-- Direct writes are blocked: RLS gives 0 rows for UPDATE, so check the effect.
update public.tasks set due_at = now() + interval '30 days' where id = '20000000-0000-0000-0000-000000000001';
select tests.ok((select due_at < now() + interval '3 days' from public.tasks where id = '20000000-0000-0000-0000-000000000001'),
  'member cannot change own deadline directly');
update public.tasks set status = 'approved' where id = '20000000-0000-0000-0000-000000000001';
select tests.ok((select status = 'todo' from public.tasks where id = '20000000-0000-0000-0000-000000000001'),
  'member cannot set status directly');
select tests.denied($$insert into public.tasks (title, client_id, assignee_id, created_by, due_at)
  values ('x', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b',
          '00000000-0000-0000-0000-00000000000b', now())$$, 'member cannot create tasks');
select tests.denied($$update public.profiles set role = 'owner' where id = '00000000-0000-0000-0000-00000000000b'$$,
  'member cannot promote self to owner');
select tests.denied($$select public.start_task('20000000-0000-0000-0000-000000000002')$$,
  'AC18 member cannot start colleague task via RPC');

-- Workflow: start → submit (needs delivery) → …
select tests.ok((select status = 'in_progress' from public.start_task('20000000-0000-0000-0000-000000000001')),
  'AC9 member starts task');
select tests.denied($$select public.submit_task('20000000-0000-0000-0000-000000000001', 'done')$$,
  'submit without a delivery file/link is rejected');
insert into public.task_attachments (task_id, kind, purpose, url, title, uploaded_by)
values ('20000000-0000-0000-0000-000000000001', 'link', 'delivery', 'https://drive.example.test/v1', 'v1',
        '00000000-0000-0000-0000-00000000000b');
select tests.ok(true, 'AC10 member adds delivery link');
select tests.ok((select round = 1 from public.submit_task('20000000-0000-0000-0000-000000000001', 'جاهز')),
  'AC11 member submits for review');
select tests.denied($$select public.review_task('20000000-0000-0000-0000-000000000001', 'approved')$$,
  'AC24 member cannot approve own task');
insert into public.task_comments (task_id, author_id, body)
values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'سؤال عن المقاسات');
select tests.denied($$insert into public.task_comments (task_id, author_id, body)
  values ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', 'x')$$,
  'member cannot comment on colleague task');
select tests.denied($$delete from public.activity_logs$$, 'member cannot delete activity log');
reset role;

-- ---------------- as Member B (isolation) ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000c');
select tests.ok((select count(*) from public.task_comments) = 0, 'B cannot read A''s comments');
select tests.ok((select count(*) from public.task_attachments) = 0, 'B cannot read A''s attachments');
select tests.ok((select count(*) from public.activity_logs where task_id = '20000000-0000-0000-0000-000000000001') = 0,
  'B cannot read A''s task activity');
reset role;

-- ---------------- as Reviewer R ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000d');
select tests.ok((select count(*) from public.tasks) = 1, 'reviewer sees only the task assigned to them for review');
select tests.ok((select count(*) from public.notifications where type = 'task_submitted') = 1, 'reviewer notified of submission');
select tests.denied($$select public.review_task('20000000-0000-0000-0000-000000000001', 'revisions_required', '')$$,
  'revision request requires feedback');
select tests.ok((select decision = 'revisions_required' from public.review_task(
  '20000000-0000-0000-0000-000000000001', 'revisions_required', 'كبّر الشعار', 3::smallint)),
  'AC12 reviewer requests revisions');
reset role;

-- ---------------- back to Member A ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000b');
select tests.ok((select status = 'revisions_required' from public.tasks where id = '20000000-0000-0000-0000-000000000001'),
  'AC13 member sees revisions_required');
select tests.ok(exists (select 1 from public.notifications where type = 'task_revisions'), 'AC13 member notified of revisions');
insert into public.task_attachments (task_id, kind, purpose, url, title, uploaded_by)
values ('20000000-0000-0000-0000-000000000001', 'link', 'delivery', 'https://drive.example.test/v2', 'v2',
        '00000000-0000-0000-0000-00000000000b');
select tests.ok((select round = 2 from public.submit_task('20000000-0000-0000-0000-000000000001', 'تم التعديل')),
  'AC14 member resubmits (round 2)');
select tests.ok((select status = 'blocked' from public.block_task('20000000-0000-0000-0000-000000000003',
  'waiting_client_files', 'بانتظار صور المنيو')), 'member blocks a task with reason');
select tests.ok((select status = 'pending' from public.request_due_date_change('20000000-0000-0000-0000-000000000003',
  now() + interval '3 days', 'العميل لم يرسل الملفات')), 'member requests a deadline extension');
reset role;

-- ---------------- as Owner ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000a');
select tests.ok((select count(*) from public.tasks) = 3, 'owner sees all tasks');
select tests.ok((select count(*) from public.client_contacts) = 1, 'owner reads client contacts');
select tests.ok((select count(*) from public.approval_queue) = 2, 'approval queue lists submission + extension request');
select tests.ok((select is_overdue from public.task_board where id = '20000000-0000-0000-0000-000000000003'),
  'AC17 overdue detected automatically');
select tests.ok((select not is_overdue from public.task_board where id = '20000000-0000-0000-0000-000000000001'),
  'not-yet-due task is not overdue');
select tests.ok((select decision = 'approved' from public.review_task('20000000-0000-0000-0000-000000000001',
  'approved', null, 5::smallint)), 'AC15 owner approves');
select tests.ok((select status = 'delivered' from public.mark_task_delivered('20000000-0000-0000-0000-000000000001')),
  'owner marks delivered');
select tests.ok((select status = 'approved' from public.decide_due_date_request(
  (select id from public.due_date_requests where status = 'pending'), true, true, 'تأخير من العميل')),
  'owner approves extension (excused)');
select tests.ok((select due_at > now() + interval '2 days' from public.tasks where id = '20000000-0000-0000-0000-000000000003'),
  'approved extension moves the deadline');
select tests.ok((select count(*) from public.activity_logs where task_id = '20000000-0000-0000-0000-000000000001'
  and action in ('task.created','task.status_changed','task.submitted','task.revisions_requested','task.approved')) >= 8,
  'AC16 activity log has the full workflow trail');
select tests.denied($$insert into public.scoring_rules (w_completion, w_punctuality, w_quality, w_communication)
  values (50, 30, 25, 10)$$, 'weights must total 100');
insert into public.scoring_rules (w_completion, w_punctuality, w_quality, w_communication) values (30, 30, 30, 10);
select tests.ok((select count(*) from public.scoring_rules) = 2, 'owner adds a new weights version (history kept)');
select tests.denied($$update public.tasks set status = 'todo' where id = '20000000-0000-0000-0000-000000000001'$$,
  'delivered is terminal even for owner');
select tests.denied($$update public.tasks set assignee_id = '00000000-0000-0000-0000-00000000000d',
  reviewer_id = '00000000-0000-0000-0000-00000000000d' where id = '20000000-0000-0000-0000-000000000002'$$,
  'a reviewer can never review their own task (constraint tasks_no_self_review)');
reset role;

-- ---------------- Suspended user ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000e');
select tests.ok((select count(*) from public.profiles) = 0, 'suspended account sees nothing');
reset role;

-- ---------------- Member cannot write scoring/approvals ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000b');
select tests.denied($$insert into public.scoring_rules (w_completion, w_punctuality, w_quality, w_communication)
  values (25, 25, 25, 25)$$, 'member cannot change scoring weights');
select tests.ok((select count(*) from public.approvals) = 0, 'member cannot read approvals');
reset role;

-- ---------------- Scheduler idempotency ----------------
select public.run_task_alerts(now() + interval '10 days');
select count(*) as n1 from public.notifications \gset
select public.run_task_alerts(now() + interval '10 days');
select tests.ok((select count(*) from public.notifications) = :n1, 'alerts job is idempotent (no duplicate notifications)');

-- ---------------- Demo purge keeps real data ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000a');
select public.purge_demo_data();
select tests.ok((select count(*) from public.clients) = 1 and (select count(*) from public.tasks) = 1,
  'purge_demo_data removes only DEMO rows');
reset role;

-- ---------------- Phase 01 additions ----------------
insert into public.tasks (id, title, client_id, assignee_id, created_by, due_at) values
  ('20000000-0000-0000-0000-000000000009', 'Comment test', '10000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-00000000000a', now() + interval '1 day');
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000c');
insert into public.task_comments (task_id, author_id, kind, body) values
  ('20000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-00000000000c', 'help_request', 'أحتاج الشعار');
select tests.act_as('00000000-0000-0000-0000-00000000000a');
select tests.ok(exists (select 1 from public.notifications where type = 'help_request'), 'help request notifies owner');
insert into public.task_comments (task_id, author_id, body) values
  ('20000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-00000000000a', 'تم الإرسال');
select tests.act_as('00000000-0000-0000-0000-00000000000c');
select tests.ok(exists (select 1 from public.notifications where type = 'task_comment'), 'owner comment notifies assignee');
select tests.ok(public.mark_all_notifications_read() >= 1, 'member marks all own notifications read');
select tests.ok(not exists (select 1 from public.notifications where read_at is null), 'no unread left for member');
select tests.ok(exists (select 1 from public.activity_logs where action = 'task.help_requested'), 'help request is in activity log');
reset role;

-- ---------------- Storage: task files ----------------
insert into storage.objects (bucket_id, name) values
  ('task-files', '20000000-0000-0000-0000-000000000002/aaa-brief.pdf');
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000b');
select tests.ok((select count(*) from storage.objects) = 0, 'member cannot see files of a colleague task');
select tests.denied($$insert into storage.objects (bucket_id, name)
  values ('task-files', '20000000-0000-0000-0000-000000000002/x.png')$$, 'member cannot upload into a colleague task');
select tests.act_as('00000000-0000-0000-0000-00000000000c');
select tests.ok((select count(*) from storage.objects) = 1, 'assignee can see own task files');
reset role;

-- ---------------- Demo seed (owner only) ----------------
set role authenticated;
select tests.act_as('00000000-0000-0000-0000-00000000000b');
select tests.denied($$select public.seed_demo_data()$$, 'member cannot seed demo data');
select tests.act_as('00000000-0000-0000-0000-00000000000a');
select public.seed_demo_data();
select tests.ok((select count(*) from public.tasks where is_demo) = 4
  and (select count(*) from public.clients where is_demo and name = 'مطعم المثال' and renewal_date = date '2027-02-01') = 1,
  'seed_demo_data creates 1 DEMO client and 4 DEMO tasks');
select tests.ok((select count(*) from public.task_board where is_demo and is_overdue) = 1, 'one DEMO task is overdue (computed)');
select tests.denied($$select public.seed_demo_data()$$, 'seeding twice is rejected');
select public.purge_demo_data();
select tests.ok(not exists (select 1 from public.clients where is_demo) and not exists (select 1 from public.tasks where is_demo),
  'purge removes the seeded DEMO data');
reset role;

-- ---------------- MFA enforced in the database ----------------
insert into auth.mfa_factors (user_id, status) values ('00000000-0000-0000-0000-00000000000a', 'verified');
set role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated', 'aal', 'aal1')::text, false);
select tests.ok((select count(*) from public.tasks) = 0 and (select count(*) from public.clients) = 0,
  'owner with verified MFA sees nothing from an aal1 session');
select tests.denied($$select public.seed_demo_data()$$, 'aal1 session cannot call owner RPCs once MFA is enrolled');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a', 'role', 'authenticated', 'aal', 'aal2')::text, false);
select tests.ok((select count(*) from public.clients) > 0, 'owner with aal2 session has full access');
select tests.act_as('00000000-0000-0000-0000-00000000000c');
select tests.ok((select count(*) from public.tasks) > 0, 'member without MFA keeps aal1 access');
reset role;
delete from auth.mfa_factors;

-- ---------------- Schema hygiene ----------------
select tests.ok(not exists (
  select 1 from pg_constraint c
  join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace
    and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
), 'every public foreign key has a leading index');
select tests.ok(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
), 'RLS enabled on every public table');

\echo 'ALL DATABASE TESTS PASSED'
