-- Calendar events for lessons, created in studio@williamparsons.me's Google Calendar by the lesson-calendar Edge Function.
-- Backup first: backup.lessons_202612112300.
alter table public.lessons
  add column if not exists mode text not null default 'online' check (mode in ('online', 'in_person')),
  add column if not exists calendar_event_id text,
  add column if not exists calendar_url text,
  add column if not exists invited_at timestamptz,
  add column if not exists invited_email text;

-- Write a secret (the Google refresh token after William connects his calendar): service role only.
create or replace function public.set_app_secret(p_key text, p_value text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.app_secrets (key, value) values (p_key, p_value)
  on conflict (key) do update set value = excluded.value, updated_at = now();
$$;
revoke execute on function public.set_app_secret(text, text) from public, anon, authenticated;
grant execute on function public.set_app_secret(text, text) to service_role;
