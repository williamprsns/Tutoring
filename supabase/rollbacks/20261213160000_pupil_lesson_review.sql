-- Put the general notes back on live_sessions, then archive the new table and drop the pupil policies and functions.
update public.live_sessions s set general_notes = n.body from public.session_notes n where n.session_id = s.id;
drop policy if exists visuals_pupil on public.visuals;
drop policy if exists visual_links_pupil on public.visual_links;
drop function if exists public.lesson_answers(uuid);
drop function if exists public.check_answer(uuid, text, text);
alter table public.session_notes set schema backup;
