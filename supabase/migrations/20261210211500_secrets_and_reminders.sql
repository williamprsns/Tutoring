-- Secrets for the Edge Functions (Resend key, cron token) live in the private schema, which the
-- API doesn't expose. Values are inserted separately, never committed to git.
create table private.app_secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table private.app_secrets enable row level security;
revoke all on private.app_secrets from public, anon, authenticated;

-- Read a secret: service role only (the Edge Functions).
create or replace function public.app_secret(p_key text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select value from private.app_secrets where key = p_key;
$$;
revoke execute on function public.app_secret(text) from public, anon, authenticated;
grant execute on function public.app_secret(text) to service_role;

-- Hourly: send reminders for lessons in the next 24 hours.
select cron.schedule(
  'lesson-reminders-hourly',
  '7 * * * *',
  $$
  select net.http_post(
    url := 'https://vhnbnayygcvmwdxijgik.supabase.co/functions/v1/lesson-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-token', (select value from private.app_secrets where key = 'cron_token')),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
