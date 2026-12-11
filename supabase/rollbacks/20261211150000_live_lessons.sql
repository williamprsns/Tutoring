-- Reverse of 20261211150000_live_lessons. Run the live_practice rollback first.
-- 1. Restore topic_stats by re-running its definition from 20261210223000_topics_insights_notes.sql.
-- 2. Then:
alter publication supabase_realtime drop table public.live_sessions, public.live_responses, public.live_notes;
drop function if exists public.live_answer(uuid, text, text, boolean, integer);
-- Keep the data: rename rather than drop (repo rule: never delete).
alter table public.live_notes set schema backup;
alter table public.live_responses set schema backup;
alter table public.live_sessions set schema backup;
