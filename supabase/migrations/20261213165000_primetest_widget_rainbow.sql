-- Lesson 2 Q2 (testing 97): find the square numbers 97 sits between, then tap each prime to test (it shows the
-- division). Adds a factor-pair rainbow visual (36) showing why you can stop at the square root.
create table if not exists backup.bank_questions_202612131650 as select * from public.bank_questions where origin = 'Lesson 2 draft: primes q4';
create table if not exists backup.assignments_202612131650 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';

update public.bank_questions set
  prompt = 'Is 97 prime? First find the square numbers it sits between, so you know where to stop. Then tap every prime you need to test.',
  widget = '{"kind": "primetest", "n": 97}'::jsonb,
  challenge = jsonb_set(jsonb_set(challenge, '{widget}', '{"kind": "primetest", "n": 143}'::jsonb),
    '{prompt}', '"Is 143 prime? Find the square numbers it sits between, then tap every prime you need to test."'::jsonb)
 where origin = 'Lesson 2 draft: primes q4';

with v as (
  insert into public.visuals (title, kind, params, note)
  values ('Factor pairs of 36: why you stop at the square root', 'rainbow', '{"n": 36}'::jsonb, 'Every factor pair has one number at or below √36 = 6.')
  returning id
), b as (
  insert into public.bank_question_visuals (question_id, visual_id, sort_order)
  select id, (select id from v), 0 from public.bank_questions where origin = 'Lesson 2 draft: primes q4'
  returning visual_id
)
insert into public.visual_links (assignment_id, question_id, visual_id, sort_order)
select a.id, 'q4', (select visual_id from b), 0
  from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';

update public.assignments a set questions = (
  select jsonb_agg(case when e ->> 'id' = 'q4' then e
      || jsonb_build_object('prompt', b.prompt, 'widget', b.widget, 'challenge', b.challenge - 'answer') else e end order by o)
    from jsonb_array_elements(a.questions) with ordinality t(e, o), public.bank_questions b where b.origin = 'Lesson 2 draft: primes q4')
 from public.lessons l where l.id = a.lesson_id and l.title = 'Lesson 2: Primes, shapes and reasoning';
