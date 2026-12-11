-- Rollback for 20261211230000_lesson_calendar.sql: keep the values, retire the columns.
create table if not exists backup.lessons_calendar_rollback as select id, mode, calendar_event_id, calendar_url, invited_at, invited_email from public.lessons;
alter table public.lessons rename column mode to mode_retired;
alter table public.lessons rename column calendar_event_id to calendar_event_id_retired;
alter table public.lessons rename column calendar_url to calendar_url_retired;
alter table public.lessons rename column invited_at to invited_at_retired;
alter table public.lessons rename column invited_email to invited_email_retired;
drop function if exists public.set_app_secret(text, text);
