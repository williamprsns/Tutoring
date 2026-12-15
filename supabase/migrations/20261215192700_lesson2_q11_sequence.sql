-- Lesson 2 Q11 (sequences): Challenge becomes a two-rule sequence 1, 2, 6, 7, 21, 22 (+1, ×3) → 66.
create table if not exists backup.assignments_202612151927 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612151927 as
  select k.* from public.assignment_keys k join backup.assignments_202612151927 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q14' then e || jsonb_build_object('challenge',
      coalesce(e -> 'challenge', '{}'::jsonb) || '{
      "type": "number",
      "prompt": "Next number: 1, 2, 6, 7, 21, 22, …",
      "hints": ["Write the jump between each pair of numbers.", "The jumps take turns: two different rules.", "+1, then ×3, then +1, then ×3…"]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q14.challenge": "66"}'::jsonb where assignment_id = v_a;
end $do$;
