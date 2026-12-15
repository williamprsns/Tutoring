-- Lesson 2 Q4: HCF and LCM together, with the prime-bricks visual (LEGO model).
--   Standard: 36 and 60 → HCF 12, LCM 180. Steps: 12 and 18 → HCF 6, LCM 36. Challenge: 90 and 126 → HCF 18, LCM 630.
create table if not exists backup.bank_questions_202612151815 as select * from public.bank_questions where origin = 'Lesson 2 draft: primes q6';
create table if not exists backup.assignments_202612151815 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612151815 as
  select k.* from public.assignment_keys k join backup.assignments_202612151815 b on b.id = k.assignment_id;
create table if not exists backup.visual_links_202612151815 as
  select v.* from public.visual_links v join backup.assignments_202612151815 b on b.id = v.assignment_id where v.question_id = 'q6';

create table if not exists backup.bank_question_visuals_202612151815 as select v.* from public.bank_question_visuals v join public.bank_questions b on b.id = v.question_id where b.origin = 'Lesson 2 draft: primes q6';

update public.bank_questions set type = 'text',
  prompt = 'Build factor trees for 36 and 60. Then find their highest common factor (HCF) and their lowest common multiple (LCM).',
  answer = 'HCF 12, LCM 180',
  widget = '{"kind": "trees", "roots": [36, 60], "ask": ["HCF", "LCM"]}'::jsonb,
  hints = array['36 = 2 × 2 × 3 × 3 and 60 = 2 × 2 × 3 × 5.', 'HCF: multiply only the bricks they share (2, 2 and 3).', 'LCM: the shared bricks once, plus the leftovers from both (a 3 and a 5).']::text[],
  steps = '{"pen": false, "iseb": false, "type": "text", "year": 5, "hints": ["12 = 2 × 2 × 3 and 18 = 2 × 3 × 3.", "HCF: they share one 2 and one 3.", "LCM: the shared 2 and 3, plus the extra 2 and the extra 3."], "answer": "HCF 6, LCM 36", "prompt": "Build factor trees for 12 and 18. Then find their HCF and their LCM.", "widget": {"kind": "trees", "roots": [12, 18], "ask": ["HCF", "LCM"]}}'::jsonb,
  challenge = '{"pen": false, "iseb": false, "type": "text", "year": 7, "hints": ["90 = 2 × 3 × 3 × 5 and 126 = 2 × 3 × 3 × 7.", "HCF: the shared bricks are 2, 3 and 3.", "LCM: 2 × 3 × 3, then the leftover 5 and 7."], "answer": "HCF 18, LCM 630", "prompt": "Build factor trees for 90 and 126. Then find their HCF and their LCM.", "widget": {"kind": "trees", "roots": [90, 126], "ask": ["HCF", "LCM"]}}'::jsonb
 where origin = 'Lesson 2 draft: primes q6';

do $do$
declare v_a uuid; r public.bank_questions; v_vis uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  select * into r from public.bank_questions where origin = 'Lesson 2 draft: primes q6';
  update public.assignments set questions = (
    select jsonb_agg(case when e ->> 'id' = 'q6' then jsonb_strip_nulls(jsonb_build_object('id', 'q6', 'prompt', r.prompt, 'type', r.type, 'widget', r.widget,
        'topic', r.topic_key, 'hints', to_jsonb(r.hints), 'pen', r.pen, 'marks', 1, 'bank_id', r.id, 'year', r.year_core,
        'steps', r.steps - 'answer', 'challenge', r.challenge - 'answer')) else e end order by o)
      from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || jsonb_build_object('q6', r.answer, 'q6.steps', r.steps ->> 'answer', 'q6.challenge', r.challenge ->> 'answer') where assignment_id = v_a;
  -- Swap the old visual for the prime bricks (the old link is kept in backup above).
  delete from public.visual_links where assignment_id = v_a and question_id = 'q6';
  insert into public.visuals (title, kind, params, note) values ('Prime bricks: HCF and LCM of 36 and 60', 'bricks', '{"a": 36, "b": 60}'::jsonb, 'Shared bricks build the HCF; shared once plus leftovers build the LCM.') returning id into v_vis;
  delete from public.bank_question_visuals where question_id = r.id;
  insert into public.bank_question_visuals (question_id, visual_id, sort_order) values (r.id, v_vis, 0);
  insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) values (v_a, 'q6', v_vis, 0);
end $do$;
