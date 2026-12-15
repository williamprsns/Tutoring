drop function if exists public.lesson_preview(uuid);
update public.assignments a set questions = b.questions from backup.assignments_202612160010 b where b.id = a.id;
