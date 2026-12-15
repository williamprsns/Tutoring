-- Lesson 2 Q14 (triangle angles): add Steps (sum = 180) and Challenge (isosceles with a 106° angle → 37°).
create table if not exists backup.assignments_202612152220 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152220 as
  select k.* from public.assignment_keys k join backup.assignments_202612152220 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q17' then e || '{
      "hints": ["The three angles of a triangle always make 180°.", "90 + 34 = 124.", "180 − 124."],
      "steps": {"pen": false, "iseb": true, "type": "number", "year": 4,
        "prompt": "The three angles inside any triangle add up to how many degrees?",
        "hints": ["Tear the corners off a triangle and put them together.", "They make a straight line."]},
      "challenge": {"pen": true, "iseb": true, "type": "number", "year": 6,
        "prompt": "An isosceles triangle has one angle of 106°. What is the size of each of the other two angles, in degrees?",
        "hints": ["Could 106° be one of the two equal angles? Try 106 + 106.", "So 106° is the odd one out, and the other two are equal.", "180 − 106 = 74. Now share it equally."]}}'::jsonb else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q17.steps": "180", "q17.challenge": "37"}'::jsonb where assignment_id = v_a;
end $do$;
