-- Removes Lesson 6 (its questions, keys, notes and visual links go with it).
delete from public.assignments where lesson_id in (select id from public.lessons where title = 'Lesson 6' and starts_at = '2027-01-02 10:00:00+00');
delete from public.lessons where title = 'Lesson 6' and starts_at = '2027-01-02 10:00:00+00';
delete from public.visuals where title = 'Polygon cut into triangles';
