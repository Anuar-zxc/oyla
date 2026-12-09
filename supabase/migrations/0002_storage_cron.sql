-- Private bucket for family documents. Path: <child_id>/<uuid>.<ext>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents', 'documents', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "docs files: read" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.member_perm(public.try_uuid((storage.foldername(name))[1]), 'docs'));
create policy "docs files: upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.is_family(public.try_uuid((storage.foldername(name))[1])));
create policy "docs files: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.is_family(public.try_uuid((storage.foldername(name))[1])));

-- Hourly job: reminders, morning digest, weekly insights (logic lives in the `cron` edge function)
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'oyla-hourly',
  '7 * * * *',
  $$
  select net.http_post(
    url := 'https://xwtsspsbwqmtksuzziba.supabase.co/functions/v1/cron',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select value from private.app_config where key = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
  $$
);

-- Housekeeping: old Telegram update ids and signup attempts
select cron.schedule(
  'oyla-cleanup',
  '17 2 * * *',
  $$
  delete from public.tg_updates where created_at < now() - interval '3 days';
  delete from public.signup_attempts where created_at < now() - interval '2 days';
  update public.profiles set tg_link_code = null, tg_link_expires = null
    where tg_link_expires is not null and tg_link_expires < now();
  $$
);
