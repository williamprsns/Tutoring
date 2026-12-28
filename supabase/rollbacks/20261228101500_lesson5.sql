-- Removes Lesson 5 (its questions, keys, notes and visual links go with it).
delete from public.assignments where lesson_id in (select id from public.lessons where title = 'Lesson 5' and starts_at = '2026-12-28 10:30:00+00');
delete from public.lessons where title = 'Lesson 5' and starts_at = '2026-12-28 10:30:00+00';
delete from public.visuals where title = 'Fraction wall: 12 out of 20';
