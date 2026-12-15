-- Lesson 2 Q8 (missing word): Challenge becomes __light, __time, __mare (night).
create table if not exists backup.assignments_202612151922 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612151922 as
  select k.* from public.assignment_keys k join backup.assignments_202612151922 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q11' then e || jsonb_build_object('challenge', '{
      "pen": false, "iseb": true, "type": "text", "year": 6,
      "prompt": "Which word goes in front of all of these: __light, __time, __mare?",
      "hints": ["Try your word in front of each one: it has to make a real word every time.", "Mare looks like a horse, but here it is the end of a longer word.", "Think of a bad dream."]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q11.challenge": "night"}'::jsonb where assignment_id = v_a;
end $do$;
