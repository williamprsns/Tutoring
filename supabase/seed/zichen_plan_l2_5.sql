-- Lesson plan warm-ups and exit checks for Lessons 2-5, plus missing tiles. Additive only.
begin;
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Mixed', 'Lesson 2 warm-up', 'Five quick questions from earlier lessons. Answer from memory, no notes. It''s fine to get some wrong: that''s how remembering gets stronger.', '[{"id": "q1", "type": "number", "topic": "maths.mental", "prompt": "1000 − 458"}, {"id": "q2", "type": "number", "topic": "maths.fractions-of", "prompt": "What is 3/4 of 48?"}, {"id": "q3", "type": "number", "topic": "maths.place-value", "prompt": "Round 5,649 to the nearest hundred."}, {"id": "q4", "type": "number", "topic": "maths.algebra-one", "prompt": "x + 23 = 61. What is x?"}, {"id": "q5", "type": "number", "topic": "science.forces", "prompt": "A box is pushed 45 N to the right and 20 N to the left. What is the size of the resultant force, in N?"}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-16T15:00:00Z' + interval '10 minutes', 'set', 'bed22bac-5d06-4499-9e00-565c2bd2656a', 5
  where not exists (select 1 from public.assignments where lesson_id = 'bed22bac-5d06-4499-9e00-565c2bd2656a' and title = 'Lesson 2 warm-up')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "542", "q2": "36", "q3": "5600", "q4": "38", "q5": "25"}'::jsonb from a;
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Maths', 'Lesson 2 exit check', 'Three questions on today''s lesson. Show your working on paper.', '[{"id": "q1", "type": "number", "topic": "maths.angles", "prompt": "Two angles of a triangle are 90° and 34°. What is the third angle, in degrees?"}, {"id": "q2", "type": "number", "topic": "maths.polygons", "prompt": "What do the interior angles of a pentagon add up to, in degrees?"}, {"id": "q3", "type": "number", "topic": "maths.area", "prompt": "A rectangle has an area of 48 cm² and one side of 6 cm. What is its perimeter, in cm?"}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-16T15:00:00Z' + interval '60 minutes', 'set', 'bed22bac-5d06-4499-9e00-565c2bd2656a', 5
  where not exists (select 1 from public.assignments where lesson_id = 'bed22bac-5d06-4499-9e00-565c2bd2656a' and title = 'Lesson 2 exit check')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "56", "q2": "540", "q3": "28"}'::jsonb from a;
insert into public.lesson_topics (lesson_id, skill_id, position)
select 'bed22bac-5d06-4499-9e00-565c2bd2656a', s.id, coalesce((select max(position) from public.lesson_topics where lesson_id = 'bed22bac-5d06-4499-9e00-565c2bd2656a'), 0) + 1
from public.skills s where s.student_id = '866c1e68-aa63-4c45-abff-99944dc36226' and s.topic_key = 'interview.thinking'
  and not exists (select 1 from public.lesson_topics lt where lt.lesson_id = 'bed22bac-5d06-4499-9e00-565c2bd2656a' and lt.skill_id = s.id);
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Maths', 'Lesson 3 warm-up', 'Five quick questions from earlier lessons. Answer from memory, no notes. It''s fine to get some wrong: that''s how remembering gets stronger.', '[{"id": "q1", "type": "number", "topic": "maths.angles", "prompt": "The interior angles of a quadrilateral add up to how many degrees?"}, {"id": "q2", "type": "number", "topic": "maths.area", "prompt": "Area of a rectangle 7 cm by 6 cm, in cm²?"}, {"id": "q3", "type": "choice", "topic": "maths.triangles", "prompt": "A triangle with all three sides different lengths is…", "options": ["equilateral", "isosceles", "scalene", "right-angled"]}, {"id": "q4", "type": "number", "topic": "maths.percentages", "prompt": "What is 20% of 70?"}, {"id": "q5", "type": "number", "topic": "maths.mean", "prompt": "Find the mean of 31, 33, 35 and 37."}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-19T15:00:00Z' + interval '10 minutes', 'set', 'd61b852c-bfad-4ffb-866c-f4bba0c7b3fe', 5
  where not exists (select 1 from public.assignments where lesson_id = 'd61b852c-bfad-4ffb-866c-f4bba0c7b3fe' and title = 'Lesson 3 warm-up')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "360", "q2": "42", "q3": "scalene", "q4": "14", "q5": "34"}'::jsonb from a;
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Mixed', 'Lesson 3 exit check', 'Three questions on today''s lesson. Show your working on paper.', '[{"id": "q1", "type": "number", "topic": "science.weight", "prompt": "What is the weight of a 55 kg swimmer on Earth (10 N/kg), in N?"}, {"id": "q2", "type": "number", "topic": "maths.speed", "prompt": "A swimmer swims 50 m in 25 s. What is her speed in metres per second?"}, {"id": "q3", "type": "choice", "topic": "science.forces", "prompt": "A hockey ball rolls along the grass and stops. Which force stopped it?", "options": ["gravity", "friction", "upthrust", "magnetism"]}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-19T15:00:00Z' + interval '60 minutes', 'set', 'd61b852c-bfad-4ffb-866c-f4bba0c7b3fe', 5
  where not exists (select 1 from public.assignments where lesson_id = 'd61b852c-bfad-4ffb-866c-f4bba0c7b3fe' and title = 'Lesson 3 exit check')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "550", "q2": "2", "q3": "friction"}'::jsonb from a;
insert into public.lesson_topics (lesson_id, skill_id, position)
select 'd61b852c-bfad-4ffb-866c-f4bba0c7b3fe', s.id, coalesce((select max(position) from public.lesson_topics where lesson_id = 'd61b852c-bfad-4ffb-866c-f4bba0c7b3fe'), 0) + 1
from public.skills s where s.student_id = '866c1e68-aa63-4c45-abff-99944dc36226' and s.topic_key = 'interview.thinking'
  and not exists (select 1 from public.lesson_topics lt where lt.lesson_id = 'd61b852c-bfad-4ffb-866c-f4bba0c7b3fe' and lt.skill_id = s.id);
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Mixed', 'Lesson 4 warm-up', 'Five quick questions from earlier lessons. Answer from memory, no notes. It''s fine to get some wrong: that''s how remembering gets stronger.', '[{"id": "q1", "type": "number", "topic": "science.weight", "prompt": "What is the weight of a 6 kg bag on Earth (10 N/kg), in N?"}, {"id": "q2", "type": "number", "topic": "maths.polygons", "prompt": "What do the interior angles of a hexagon add up to, in degrees?"}, {"id": "q3", "type": "number", "topic": "maths.speed", "prompt": "A swimmer covers 100 m in 50 s. Speed in metres per second?"}, {"id": "q4", "type": "number", "topic": "maths.fractions-of", "prompt": "What is 2/3 of 36?"}, {"id": "q5", "type": "text", "topic": "maths.equivalent", "prompt": "Simplify 12/16."}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-22T10:00:00Z' + interval '10 minutes', 'set', '7d91d489-ac69-40c7-8541-3dd52a2f620f', 5
  where not exists (select 1 from public.assignments where lesson_id = '7d91d489-ac69-40c7-8541-3dd52a2f620f' and title = 'Lesson 4 warm-up')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "60", "q2": "720", "q3": "2", "q4": "24", "q5": "3/4"}'::jsonb from a;
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Maths', 'Lesson 4 exit check', 'Three questions on today''s lesson. Show your working on paper.', '[{"id": "q1", "type": "number", "topic": "maths.fdp", "prompt": "Write 3/20 as a percentage (just the number)."}, {"id": "q2", "type": "choice", "topic": "maths.ordering", "prompt": "Which is smallest?", "options": ["0.4", "3/8", "42%", "2/5"]}, {"id": "q3", "type": "number", "topic": "maths.percentages", "prompt": "A £45 cricket bat has 20% off. New price in pounds?"}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-22T10:00:00Z' + interval '60 minutes', 'set', '7d91d489-ac69-40c7-8541-3dd52a2f620f', 5
  where not exists (select 1 from public.assignments where lesson_id = '7d91d489-ac69-40c7-8541-3dd52a2f620f' and title = 'Lesson 4 exit check')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "15", "q2": "3/8", "q3": "36"}'::jsonb from a;
insert into public.lesson_topics (lesson_id, skill_id, position)
select '7d91d489-ac69-40c7-8541-3dd52a2f620f', s.id, coalesce((select max(position) from public.lesson_topics where lesson_id = '7d91d489-ac69-40c7-8541-3dd52a2f620f'), 0) + 1
from public.skills s where s.student_id = '866c1e68-aa63-4c45-abff-99944dc36226' and s.topic_key = 'interview.thinking'
  and not exists (select 1 from public.lesson_topics lt where lt.lesson_id = '7d91d489-ac69-40c7-8541-3dd52a2f620f' and lt.skill_id = s.id);
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Mixed', 'Lesson 5 warm-up', 'Five quick questions from earlier lessons. Answer from memory, no notes. It''s fine to get some wrong: that''s how remembering gets stronger.', '[{"id": "q1", "type": "number", "topic": "maths.fractions-of", "prompt": "What is 3/5 of 40?"}, {"id": "q2", "type": "number", "topic": "maths.fdp", "prompt": "Write 0.45 as a percentage (just the number)."}, {"id": "q3", "type": "number", "topic": "maths.angles", "prompt": "Two angles of a triangle are 72° and 55°. What is the third, in degrees?"}, {"id": "q4", "type": "number", "topic": "maths.mean", "prompt": "Find the mean of 12, 15, 18 and 23."}, {"id": "q5", "type": "choice", "topic": "science.forces", "prompt": "A swimmer pushes forward with 80 N and the water resistance is 80 N. Her speed is…", "options": ["increasing", "staying the same", "decreasing"]}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-28T10:00:00Z' + interval '10 minutes', 'set', '884b6449-5820-41fa-9fb9-dbd19fb5ac48', 5
  where not exists (select 1 from public.assignments where lesson_id = '884b6449-5820-41fa-9fb9-dbd19fb5ac48' and title = 'Lesson 5 warm-up')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "24", "q2": "45", "q3": "53", "q4": "17", "q5": "staying the same"}'::jsonb from a;
with a as (
  insert into public.assignments (student_id, kind, subject, title, instructions, questions, source, due_at, status, lesson_id, points)
  select '866c1e68-aa63-4c45-abff-99944dc36226', 'practice', 'Maths', 'Lesson 5 exit check', 'Three questions on today''s lesson. Show your working on paper.', '[{"id": "q1", "type": "choice", "topic": "maths.primes", "prompt": "Is 91 prime?", "options": ["prime", "not prime"]}, {"id": "q2", "type": "number", "topic": "maths.hcf-lcm", "prompt": "What is the highest common factor of 42 and 56?"}, {"id": "q3", "type": "number", "topic": "maths.powers", "prompt": "What is 2⁵?"}]'::jsonb, 'Lesson plan (Dec 2026), written for ZiChen',
         timestamptz '2026-12-28T10:00:00Z' + interval '60 minutes', 'set', '884b6449-5820-41fa-9fb9-dbd19fb5ac48', 5
  where not exists (select 1 from public.assignments where lesson_id = '884b6449-5820-41fa-9fb9-dbd19fb5ac48' and title = 'Lesson 5 exit check')
  returning id)
insert into public.assignment_keys (assignment_id, answers) select id, '{"q1": "not prime", "q2": "14", "q3": "32"}'::jsonb from a;
commit;
