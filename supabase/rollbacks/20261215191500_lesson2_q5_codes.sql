update public.assignments a set questions = b.questions from backup.assignments_202612151915 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612151915 b where b.assignment_id = k.assignment_id;
delete from public.visual_links v using backup.assignments_202612151915 b where v.assignment_id = b.id and v.question_id = 'q8';
insert into public.visual_links select * from backup.visual_links_202612151915;
