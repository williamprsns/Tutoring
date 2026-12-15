-- Lesson 2 Q6 (odd one out): a harder Challenge about quadrilaterals' sides. Trapezium is the only one without two pairs of equal sides.
create table if not exists backup.assignments_202612151918 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612151918 as
  select k.* from public.assignment_keys k join backup.assignments_202612151918 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q9' then e || jsonb_build_object('challenge', '{
      "pen": false, "iseb": true, "type": "choice", "year": 6,
      "prompt": "Which shape is the odd one out?",
      "options": ["square", "rhombus", "kite", "trapezium"],
      "hints": ["Sketch each shape and look at the lengths of its sides.", "Three of them have two pairs of equal sides.", "A kite has two pairs too: they are next to each other, not opposite."]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q9.challenge": "trapezium"}'::jsonb where assignment_id = v_a;
end $do$;
