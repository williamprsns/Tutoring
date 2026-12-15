-- Lesson 2 Q13 (letter values): Challenge becomes "which word is worth exactly 50?" (LION).
create table if not exists backup.assignments_202612152217 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152217 as
  select k.* from public.assignment_keys k join backup.assignments_202612152217 b on b.id = k.assignment_id;
do $do$
declare v_a uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q16' then e || jsonb_build_object('challenge',
      coalesce(e -> 'challenge', '{}'::jsonb) || '{
      "type": "choice", "pen": true,
      "prompt": "If A = 1, B = 2 … Z = 26, which word is worth exactly 50?",
      "options": ["BOOK", "PEAR", "LION", "SHIP"],
      "hints": ["Work out every word: they are all close to 50.", "M is 13, the halfway letter. Count back from Z = 26 for late letters.", "L = 12, I = 9, O = 15, N = 14."]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q16.challenge": "LION"}'::jsonb where assignment_id = v_a;
end $do$;
