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
