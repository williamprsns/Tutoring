-- Lesson 2 renamed "Primes, angles and puzzles" and moved to today, Wed 16 Dec 2026, 16:00-17:30 London (GMT).
create table if not exists backup.lessons_202612161008 as select * from public.lessons where id = '328be58a-e282-452d-955e-7caea812cb43';
update public.lessons set title = 'Lesson 2: Primes, angles and puzzles', starts_at = '2026-12-16 16:00:00+00', ends_at = '2026-12-16 17:30:00+00', updated_at = now()
 where id = '328be58a-e282-452d-955e-7caea812cb43';
update public.assignments set title = 'Lesson 2: Primes, angles and puzzles' where id = 'e3a37cca-b200-4c56-8298-a9638ea69caa' and title like 'Lesson 2:%';
