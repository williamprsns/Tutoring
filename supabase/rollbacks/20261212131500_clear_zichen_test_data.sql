-- Restore ZiChen's test data from the backup tables.
insert into public.live_sessions select * from backup.live_sessions_202612121315 on conflict do nothing;
insert into public.live_responses select * from backup.live_responses_202612121315 on conflict do nothing;
insert into public.live_answer_log select * from backup.live_answer_log_202612121315 on conflict do nothing;
insert into public.live_marks select * from backup.live_marks_202612121315 on conflict do nothing;
insert into public.live_notes select * from backup.live_notes_202612121315 on conflict do nothing;
insert into public.live_presence select * from backup.live_presence_202612121315 on conflict do nothing;
insert into public.question_notes select * from backup.question_notes_202612121315 on conflict do nothing;
update public.skills s set status = b.status, updated_at = b.updated_at from backup.skills_202612121315 b where s.id = b.id;
