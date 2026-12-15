update public.assignments a set questions = b.questions from backup.assignments_202612152315 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612152315 b where b.assignment_id = k.assignment_id;
delete from public.visual_links where question_id = 'q25' and visual_id in (select id from public.visuals where kind = 'dissolve' and title = 'Dissolving on a scale');
delete from public.visuals where kind = 'dissolve' and title = 'Dissolving on a scale';
