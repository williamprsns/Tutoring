update public.assignments a set questions = b.questions from backup.assignments_202612161528 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612161528 b where b.assignment_id = k.assignment_id;
