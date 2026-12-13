drop function if exists public.homework_done(uuid, boolean);
alter table public.homework_items set schema backup;
-- assignments.homework stays (harmless default false).
