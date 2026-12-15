update public.assignments a set questions = b.questions from backup.assignments_202612152355 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612152355 b where b.assignment_id = k.assignment_id;
update public.visual_links vl set visual_id = b.visual_id from backup.visual_links_202612152355 b where b.assignment_id = vl.assignment_id and b.question_id = vl.question_id;
