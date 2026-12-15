-- Lesson 2 Q15/Q16 were duplicates (quadrilateral sum = 360). Q15 → missing quadrilateral angle; Q16 → angles around a point. Both get Steps and Challenge.
create table if not exists backup.assignments_202612152222 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152222 as
  select k.* from public.assignment_keys k join backup.assignments_202612152222 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case
    when e ->> 'id' = 'q18' then (e - 'bank_id') || '{
      "pen": true, "iseb": true,
      "prompt": "A quadrilateral has angles of 93°, 112° and 74°. What is the fourth angle, in degrees?",
      "hints": ["The four angles of a quadrilateral make 360°.", "93 + 112 + 74 = 279.", "360 − 279."],
      "steps": {"pen": false, "iseb": true, "type": "number", "year": 4,
        "prompt": "The four angles inside any quadrilateral add up to how many degrees?",
        "hints": ["A quadrilateral splits into two triangles.", "Two lots of 180."]},
      "challenge": {"pen": true, "iseb": true, "type": "number", "year": 6,
        "prompt": "A kite has two equal angles. Its other two angles are 128° and 46°. What is each of the equal angles, in degrees?",
        "hints": ["All four angles make 360°.", "128 + 46 = 174, so the equal pair share 186°.", "Halve 186."]}}'::jsonb
    when e ->> 'id' = 'q19' then (e - 'bank_id') || '{
      "pen": true, "iseb": true,
      "prompt": "Three angles meet at a point. Two of them are 145° and 98°. What is the third, in degrees?",
      "hints": ["Angles all the way round a point make a full turn: 360°.", "145 + 98 = 243.", "360 − 243."],
      "steps": {"pen": false, "iseb": true, "type": "number", "year": 4,
        "prompt": "Angles all the way around a point add up to how many degrees?",
        "hints": ["It is one full turn.", "Four right angles."]},
      "challenge": {"pen": true, "iseb": true, "type": "number", "year": 6,
        "prompt": "Four angles meet at a point. Two of them are 77° each, and the other two are equal. What is each of the other two, in degrees?",
        "hints": ["All four make 360°.", "77 + 77 = 154, so the other two share 206°.", "Halve 206."]}}'::jsonb
    else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q18": "81", "q18.steps": "360", "q18.challenge": "93", "q19": "117", "q19.steps": "360", "q19.challenge": "103"}'::jsonb where assignment_id = v_a;
end $do$;
