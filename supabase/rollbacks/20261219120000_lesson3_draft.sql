-- Undo the Lesson 3 draft.
do $do$
declare v_lesson uuid;
begin
  select id into v_lesson from public.lessons where student_id = '866c1e68-aa63-4c45-abff-99944dc36226' and title in ('Lesson 3: Factor trees and reasoning', 'Lesson 3');
  delete from public.visual_links where assignment_id in (select id from public.assignments where lesson_id = v_lesson);
  delete from public.assignment_keys where assignment_id in (select id from public.assignments where lesson_id = v_lesson);
  delete from public.assignments where lesson_id = v_lesson;
  delete from public.lesson_topics where lesson_id = v_lesson;
  delete from public.lesson_notes where lesson_id = v_lesson;
  delete from public.lessons where id = v_lesson;
  delete from public.visuals where kind = 'twotrees' and title = 'Two factor trees, same primes';
end $do$;
