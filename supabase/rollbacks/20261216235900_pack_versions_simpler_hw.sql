-- Put the 7-question pack back from the saved version, and move the versions table to backup.
update public.assignments a set questions = v.questions, points = 7, title = 'Lesson 2 homework: practice questions'
  from (select questions from public.assignment_versions where assignment_id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10' order by saved_at limit 1) v
 where a.id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
update public.assignment_keys k set answers = v.answers
  from (select answers from public.assignment_versions where assignment_id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10' order by saved_at limit 1) v
 where k.assignment_id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
update public.homework_items set title = 'Lesson 2 homework: practice questions' where ref = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
alter table public.assignment_versions set schema backup;
