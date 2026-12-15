-- Lesson 2 Q19 (pentagon angles): add Steps (3 triangles from one corner) and Challenge (each angle of a regular pentagon = 108).
create table if not exists backup.assignments_202612152236 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152236 as
  select k.* from public.assignment_keys k join backup.assignments_202612152236 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q22' then e || '{
      "hints": ["Draw lines from one corner to every other corner.", "You get 3 triangles.", "3 × 180."],
      "steps": {"pen": true, "iseb": true, "type": "number", "year": 5,
        "prompt": "Draw a pentagon. From one corner, draw straight lines to every other corner you can. How many triangles do you make?",
        "hints": ["A pentagon has 5 corners.", "You can''t draw a line to the corner you start from or to the two next to it."]},
      "challenge": {"pen": true, "iseb": true, "type": "number", "year": 6,
        "prompt": "A regular pentagon has five equal angles. What is the size of each angle, in degrees?",
        "hints": ["First find the total: a pentagon splits into 3 triangles.", "3 × 180 = 540.", "Share 540 equally between 5 angles."]}}'::jsonb else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q22.steps": "3", "q22.challenge": "108"}'::jsonb where assignment_id = v_a;
end $do$;
