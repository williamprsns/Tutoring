update public.bank_questions q set prompt = b.prompt, widget = b.widget, challenge = b.challenge from backup.bank_questions_202612131650 b where b.id = q.id;
update public.assignments a set questions = b.questions from backup.assignments_202612131650 b where b.id = a.id;
-- The rainbow visual and its links can stay (or be moved to backup by hand).
