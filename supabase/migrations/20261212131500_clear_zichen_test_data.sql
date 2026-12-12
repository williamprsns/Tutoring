-- Clear every piece of test data from ZiChen's record before his first real lesson (William's request, 12 Dec 2026).
-- Keeps: his profile, Lesson 1 (90fe8343...) and its Big check-up assignment (256f6191...) and answer keys, his topic list.
-- Moves to backup (copy, then remove from public): all his live sessions (all were practice or test runs) and their
-- responses, answer log, marks, notes and presence; the test RAG ratings on the Big check-up; and resets the 10 topics
-- that test answers had auto-set to Learning back to Not started.
create temp table zs on commit drop as
  select id from public.live_sessions where student_id = '866c1e68-aa63-4c45-abff-99944dc36226';

create table backup.live_sessions_202612121315 as select * from public.live_sessions where id in (select id from zs);
create table backup.live_responses_202612121315 as select * from public.live_responses where session_id in (select id from zs);
create table backup.live_answer_log_202612121315 as select * from public.live_answer_log where session_id in (select id from zs);
create table backup.live_marks_202612121315 as select * from public.live_marks where session_id in (select id from zs);
create table backup.live_notes_202612121315 as select * from public.live_notes where session_id in (select id from zs);
create table backup.live_presence_202612121315 as select * from public.live_presence where session_id in (select id from zs);
create table backup.question_notes_202612121315 as select * from public.question_notes where assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439';
create table backup.skills_202612121315 as select * from public.skills where student_id = '866c1e68-aa63-4c45-abff-99944dc36226';

delete from public.live_responses where session_id in (select id from zs);
delete from public.live_answer_log where session_id in (select id from zs);
delete from public.live_marks where session_id in (select id from zs);
delete from public.live_notes where session_id in (select id from zs);
delete from public.live_presence where session_id in (select id from zs);
delete from public.live_sessions where id in (select id from zs);
delete from public.question_notes where assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439';
update public.skills set status = 'not_started', updated_at = now()
  where student_id = '866c1e68-aa63-4c45-abff-99944dc36226' and status = 'learning' and status_manual = false;
