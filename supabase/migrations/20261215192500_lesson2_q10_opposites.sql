-- Lesson 2 Q10 (opposites): Challenge options become synonym traps (eager, unwilling, hesitant, calm).
create table if not exists backup.assignments_202612151925 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612151925 as
  select k.* from public.assignment_keys k join backup.assignments_202612151925 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q13' then e || jsonb_build_object('challenge',
      coalesce(e -> 'challenge', '{}'::jsonb) || '{
      "type": "choice",
      "prompt": "Which word means the opposite of ''reluctant''?",
      "options": ["eager", "unwilling", "hesitant", "calm"],
      "hints": ["Read the question again: same, or opposite?", "Reluctant means you don''t really want to do something.", "Which word means you can''t wait to do it?"]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q13.challenge": "eager"}'::jsonb where assignment_id = v_a;
end $do$;
