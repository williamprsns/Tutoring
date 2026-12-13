-- Lesson 2: only three prime questions, all hands-on. Q2 and Q3 (like Lesson 1's) and Q7 (Is 91 prime?) come out;
-- their ideas move into the Steps versions: "tap the primes from 40 to 60" and "smallest factor of 57".
-- Q6 becomes a harder, visual HCF: build factor trees for 36 and 60, then give the HCF.
create table if not exists backup.assignments_202612131630 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612131630 as
  select k.* from public.assignment_keys k join backup.assignments_202612131630 b on b.id = k.assignment_id;
create table if not exists backup.bank_questions_202612131630 as select * from public.bank_questions where origin like 'Lesson 2 draft: primes q%';

update public.bank_questions set steps = '{"pen": false, "iseb": false, "type": "text", "year": 4, "hints": ["Cross out the even numbers (only 2 is an even prime).", "Cross out anything ending in 5.", "Check what is left: does 3 or 7 go into it?"], "answer": "41, 43, 47, 53, 59", "prompt": "Warm-up: tap every prime number from 40 to 60.", "widget": {"kind": "pick", "from": 40, "to": 60}}'::jsonb
 where origin = 'Lesson 2 draft: primes q4';
update public.bank_questions set steps = '{"pen": false, "iseb": false, "type": "number", "year": 4, "hints": ["Is 57 even? Then 2 isn''t a factor.", "Add its digits: 5 + 7 = 12.", "If the digits add up to a multiple of 3, then 3 is a factor."], "answer": "3", "prompt": "57 isn''t prime. What is its smallest factor, other than 1?"}'::jsonb
 where origin = 'Lesson 2 draft: primes q5';

insert into public.bank_questions (subject, topic_key, years, year_core, type, prompt, options, answer, hints, widget, steps, challenge, origin) values
('Maths', 'maths.hcf-lcm', '{5,6,7}'::smallint[], 6, 'number',
 'Build factor trees for 36 and 60. Then find their highest common factor (HCF).', '{}'::text[], '12',
 array['36 = 2 × 2 × 3 × 3 and 60 = 2 × 2 × 3 × 5.', 'Which primes are in both? Pair them up.', 'Multiply the primes they share: 2 × 2 × 3.']::text[],
 '{"kind": "trees", "roots": [36, 60]}'::jsonb,
 '{"pen": false, "iseb": false, "type": "number", "year": 5, "hints": ["12 = 2 × 2 × 3 and 18 = 2 × 3 × 3.", "Which primes are in both?", "They share one 2 and one 3: 2 × 3."], "answer": "6", "prompt": "Build factor trees for 12 and 18. Then find their highest common factor (HCF).", "widget": {"kind": "trees", "roots": [12, 18]}}'::jsonb,
 '{"pen": false, "iseb": false, "type": "number", "year": 7, "hints": ["12 = 2 × 2 × 3 and 18 = 2 × 3 × 3.", "The LCM needs every prime, as many times as it appears in either number.", "2 × 2 × 3 × 3."], "answer": "36", "prompt": "Build factor trees for 12 and 18. Then find their lowest common multiple (LCM).", "widget": {"kind": "trees", "roots": [12, 18]}}'::jsonb,
 'Lesson 2 draft: primes q6');

do $do$
declare v_a uuid; v_l uuid; v_q jsonb; v_keys jsonb; r record; v_new jsonb;
begin
  select a.id, a.questions, l.id into v_a, v_q, v_l from public.assignments a join public.lessons l on l.id = a.lesson_id
   where l.title = 'Lesson 2: Primes, shapes and reasoning' and l.status::text = 'draft';
  if v_a is null then raise exception 'Lesson 2 draft not found'; end if;
  select answers into v_keys from public.assignment_keys where assignment_id = v_a;
  for r in select b.*, split_part(b.origin, ' ', 5) as slot from public.bank_questions b where b.origin in ('Lesson 2 draft: primes q4', 'Lesson 2 draft: primes q5', 'Lesson 2 draft: primes q6') loop
    v_new := jsonb_strip_nulls(jsonb_build_object('id', r.slot, 'prompt', r.prompt, 'type', r.type, 'widget', r.widget, 'topic', r.topic_key,
      'hints', to_jsonb(r.hints), 'pen', r.pen, 'marks', 1, 'bank_id', r.id, 'year', r.year_core,
      'steps', r.steps - 'answer', 'challenge', r.challenge - 'answer'));
    select jsonb_agg(case when e ->> 'id' = r.slot then v_new else e end order by o) into v_q from jsonb_array_elements(v_q) with ordinality t(e, o);
    v_keys := v_keys - r.slot - (r.slot || '.steps') - (r.slot || '.challenge')
      || jsonb_build_object(r.slot, r.answer, r.slot || '.steps', r.steps ->> 'answer', r.slot || '.challenge', r.challenge ->> 'answer');
  end loop;
  -- Take out Q2, Q3 and Q7 (kept in backup above).
  select jsonb_agg(e order by o) into v_q from jsonb_array_elements(v_q) with ordinality t(e, o) where e ->> 'id' not in ('q2', 'q3', 'q7');
  v_keys := v_keys - 'q2' - 'q2.steps' - 'q2.challenge' - 'q3' - 'q3.steps' - 'q3.challenge' - 'q7' - 'q7.steps' - 'q7.challenge';
  update public.assignments set questions = v_q, points = jsonb_array_length(v_q) where id = v_a;
  update public.assignment_keys set answers = v_keys where assignment_id = v_a;
  update public.lesson_notes set notes =
'Draft written from Lesson 1. 37 questions; we won''t finish them all, and anything left carries over.
1. Warm-up (Q1): invent anything. Easier: a weekend you enjoyed. Harder: invent a sport and its rules.
2. Primes (Q2 to Q4), all hands-on: tap the numbers you need to test 97 with; build a factor tree for 60; factor trees for 36 and 60, then the HCF. The Steps versions practise spotting primes (40 to 60) and smallest factors (57).
3. Verbal reasoning (Q5 to Q13): letter codes and word logic, not reached in Lesson 1.
4. Geometry (Q14 to Q21): angles in triangles and quadrilaterals, area and perimeter, polygons.
5. Science (Q22 to Q29), all new: dissolving and mass, reversible changes, life cycles, pollination, light and shadows, circuits.
6. Non-verbal reasoning (Q30 to Q37): nets, rotations and reflections, not reached in Lesson 1.'
   where lesson_id = v_l;
end $do$;
