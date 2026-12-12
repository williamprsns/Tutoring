update public.assignments a set questions = b.questions from backup.assignments_202612121245 b where a.id = b.id;
update public.bank_questions q set challenge = b.challenge from backup.bank_questions_202612121245 b where q.id = b.id;
