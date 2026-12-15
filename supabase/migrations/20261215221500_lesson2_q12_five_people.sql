-- Lesson 2 Q12 (ordering): Challenge becomes five people, "who is in the middle?" (Gus, Fay, Eve, Dan, Hal → Eve).
create table if not exists backup.assignments_202612152215 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152215 as
  select k.* from public.assignment_keys k join backup.assignments_202612152215 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q15' then e || jsonb_build_object('challenge',
      coalesce(e -> 'challenge', '{}'::jsonb) || '{
      "type": "text", "pen": true,
      "prompt": "Eve is taller than Dan but shorter than Fay. Gus is taller than Fay. Hal is shorter than Dan. Who is in the middle?",
      "hints": ["Write the names in a line from tallest to shortest, one clue at a time.", "Start with Fay, Eve, Dan. Then where do Gus and Hal go?", "Gus, Fay, Eve, Dan, Hal: who is third?"]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q15.challenge": "Eve"}'::jsonb where assignment_id = v_a;
end $do$;
