update public.assignments a set questions = b.questions, points = b.points from backup.assignments_202612131630 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612131630 b where b.assignment_id = k.assignment_id;
update public.bank_questions q set steps = b.steps from backup.bank_questions_202612131630 b where b.id = q.id;
update public.bank_questions set archived = true where origin = 'Lesson 2 draft: primes q6';
