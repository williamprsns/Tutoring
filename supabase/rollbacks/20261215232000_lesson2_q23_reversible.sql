update public.assignments a set questions = b.questions from backup.assignments_202612152320 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612152320 b where b.assignment_id = k.assignment_id;
delete from public.visual_links where question_id = 'q26' and visual_id in (select id from public.visuals where kind = 'balloon' and title = 'Sealed fizz on a scale');
delete from public.visuals where kind = 'balloon' and title = 'Sealed fizz on a scale';
