-- Removes Lesson 4 (its questions, keys, notes and visual links go with it). Only while it's a draft.
delete from public.assignments where lesson_id in (select id from public.lessons where title = 'Lesson 4' and status = 'draft');
delete from public.lessons where title = 'Lesson 4' and status = 'draft';
