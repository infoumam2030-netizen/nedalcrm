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
