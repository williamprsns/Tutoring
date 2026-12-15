-- Lesson 2 Q7 (analogy): Challenge becomes "Fish is to school as wolf is to…" (pack), testing collective nouns; den is the trap.
create table if not exists backup.assignments_202612151920 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612151920 as
  select k.* from public.assignment_keys k join backup.assignments_202612151920 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q10' then e || jsonb_build_object('challenge', '{
      "pen": false, "iseb": true, "type": "choice", "year": 6,
      "prompt": "Fish is to school as wolf is to…",
      "options": ["pack", "den", "cub", "howl"],
      "hints": ["Say the link out loud: a school is a … of fish.", "A school is a group of fish. What is a group of wolves called?", "Careful: a den is where wolves live, not what a group of them is called."]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q10.challenge": "pack"}'::jsonb where assignment_id = v_a;
end $do$;
