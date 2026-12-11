-- Reverse of 20261211213000_live_lessons_v2. Backups taken first: backup.live_sessions_202612112115, backup.question_notes_202612112115.
-- 1. Restore live_answer from 20261211150000_live_lessons.sql (re-run its definition).
-- 2. Then:
alter publication supabase_realtime drop table public.live_presence, public.live_answer_log;
drop function if exists public.live_ping(text, text, jsonb);
-- Keep the data: move tables to the backup schema rather than dropping them (repo rule: never delete).
alter table public.student_games set schema backup;
alter table public.visual_links set schema backup;
alter table public.visuals set schema backup;
alter table public.live_answer_log set schema backup;
alter table public.live_presence set schema backup;
alter table public.live_marks set schema backup;
-- The four new live_sessions columns (general_notes, visual, game, pen) can stay; nothing older reads them.
