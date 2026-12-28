-- Puts Lesson 5 back to its first 11 questions. Only before the lesson has a live session.
update public.assignments a set questions = b.questions from backup.lesson5_202612281022 b where a.id = b.id;
update public.assignment_keys k set answers = b.answers from backup.lesson5_202612281022 b where k.assignment_id = b.id;
update public.lesson_notes n set notes = b.notes from backup.lesson5_202612281022 b join public.assignments a on a.id = b.id where n.lesson_id = a.lesson_id;
delete from public.visual_links where assignment_id in (select id from backup.lesson5_202612281022);
insert into public.visual_links select r.* from backup.lesson5_202612281022 b, jsonb_populate_recordset(null::public.visual_links, b.links) r;
