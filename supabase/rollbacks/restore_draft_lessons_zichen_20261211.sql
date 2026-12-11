-- Restore ZiChen's draft lessons 2-10 (moved to backup on 11 Dec 2026 so William can focus on Lesson 1).
-- Run all of it, or restore one lesson by adding "where id = '<lesson id>'" (and the matching lesson_id/assignment filters).
-- Check dates first: starts_at/ends_at are the original Dec-Jan slots.
begin;
insert into public.lessons select * from backup.draft_lessons_zichen_20261211 on conflict (id) do nothing;
insert into public.lesson_topics select * from backup.draft_lesson_topics_zichen_20261211 on conflict do nothing;
insert into public.lesson_notes select * from backup.draft_lesson_notes_zichen_20261211 on conflict do nothing;
insert into public.assignments select * from backup.draft_assignments_zichen_20261211 on conflict (id) do nothing;
insert into public.assignment_keys select * from backup.draft_assignment_keys_zichen_20261211 on conflict do nothing;
update public.skills s set lesson_id = b.lesson_id from backup.draft_skill_links_zichen_20261211 b where s.id = b.skill_id;
commit;
-- Every question built so far, with answer keys: select title, lesson_title, questions, answers from backup.question_bank_zichen_20261211;
