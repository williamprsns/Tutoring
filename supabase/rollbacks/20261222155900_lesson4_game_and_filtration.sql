-- Puts Lesson 4's questions and keys back to how they were before 15:57 on 22 Dec 2026 (Q1 and Q13).
with v as (select questions, answers from public.assignment_versions where assignment_id = '32e3fba1-aa0a-456a-9780-732977599192' and note like 'Before 22 Dec 15:57 edit%' order by saved_at limit 1),
 a as (update public.assignments set questions = v.questions from v where id = '32e3fba1-aa0a-456a-9780-732977599192' returning 1)
update public.assignment_keys k set answers = v.answers from v where k.assignment_id = '32e3fba1-aa0a-456a-9780-732977599192';
