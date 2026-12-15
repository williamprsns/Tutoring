-- Lesson 2 Q17 (area): core becomes a U-shape (96 − 20 = 76); Steps keeps 12 × 8 = 96; Challenge is the pool path (406 − 250 = 156).
create table if not exists backup.assignments_202612152232 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152232 as
  select k.* from public.assignment_keys k join backup.assignments_202612152232 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q20' then (e - 'bank_id') || '{
      "pen": true, "iseb": true,
      "prompt": "A U-shaped garden is made from a 12 m by 8 m rectangle with a 4 m wide, 5 m deep piece cut out of the middle of the top edge. What is the area of the garden, in m²?",
      "hints": ["Find the area of the whole rectangle first.", "12 × 8 = 96. The cut-out piece is 4 × 5.", "96 − 20."],
      "steps": {"pen": false, "iseb": true, "type": "number", "year": 4,
        "prompt": "What is the area of a 12 cm by 8 cm rectangle, in cm²?",
        "hints": ["Area of a rectangle = length × width.", "12 × 8."]},
      "challenge": {"pen": true, "iseb": true, "type": "number", "year": 6,
        "prompt": "A swimming pool is 25 m long and 10 m wide. A path 2 m wide goes all the way round it. What is the area of the path, in m²?",
        "hints": ["Draw it: a big rectangle (pool + path) with the pool inside.", "The path adds 2 m on BOTH ends, so the big rectangle is 29 m by 14 m.", "29 × 14 = 406. Take away the pool: 25 × 10 = 250."]}}'::jsonb else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q20": "76", "q20.steps": "96", "q20.challenge": "156"}'::jsonb where assignment_id = v_a;
end $do$;
