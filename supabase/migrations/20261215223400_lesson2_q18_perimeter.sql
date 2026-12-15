-- Lesson 2 Q18 (area to perimeter): add Steps (perimeter of 6 × 8 = 28) and Challenge (area 36, perimeter 26 → longer side 9).
create table if not exists backup.assignments_202612152234 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152234 as
  select k.* from public.assignment_keys k join backup.assignments_202612152234 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q21' then e || '{
      "pen": true,
      "hints": ["First find the missing side: 6 × ? = 48.", "The other side is 8 cm.", "Perimeter = 6 + 8 + 6 + 8."],
      "steps": {"pen": false, "iseb": true, "type": "number", "year": 4,
        "prompt": "What is the perimeter of a rectangle 6 cm by 8 cm, in cm?",
        "hints": ["Perimeter is the distance all the way round.", "6 + 8 + 6 + 8."]},
      "challenge": {"pen": true, "iseb": true, "type": "number", "year": 6,
        "prompt": "A rectangle has an area of 36 cm² and a perimeter of 26 cm. How long is its longer side, in cm?",
        "hints": ["Half the perimeter is one long side plus one short side: 13.", "List the factor pairs of 36: 1 × 36, 2 × 18, 3 × 12…", "Which pair adds up to 13?"]}}'::jsonb else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q21.steps": "28", "q21.challenge": "9"}'::jsonb where assignment_id = v_a;
end $do$;
