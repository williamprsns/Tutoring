-- Publish the earlier version of the site first: the new one writes these columns.
drop function if exists public.live_choose(uuid, text, text);
alter table public.live_sessions drop constraint if exists live_sessions_stage_check;
alter table public.live_sessions drop column if exists stage, drop column if exists choices, drop column if exists explain;
