-- Lesson 2 Q5 (letter codes): old Challenge (shift 2) becomes the standard; old standard (shift 1) becomes Steps;
-- new Challenge shifts backwards and wraps from A to Z. Visual: an alphabet strip with shift 2 (a new visual, so
-- Lesson 1's shift-1 strip is untouched).
create table if not exists backup.assignments_202612151915 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612151915 as
  select k.* from public.assignment_keys k join backup.assignments_202612151915 b on b.id = k.assignment_id;
create table if not exists backup.visual_links_202612151915 as
  select v.* from public.visual_links v join backup.assignments_202612151915 b on b.id = v.assignment_id where v.question_id = 'q8';

do $do$
declare v_a uuid; v_vis uuid; v_new jsonb := '{
  "id": "q8", "pen": true, "iseb": true, "type": "text", "year": 6, "marks": 1, "topic": "reasoning.codes", "bank_id": "Q0024",
  "prompt": "If CAT is written ECV, how is FISH written?",
  "hints": ["Compare C and E: how many letters on?", "Every letter moves 2 on.", "Move F, I, S and H each 2 on."],
  "steps": {"pen": false, "iseb": true, "type": "text", "year": 5, "prompt": "If CAT is written DBU, how is DOG written?",
            "hints": ["Compare C with D, A with B, T with U.", "Each letter moves one step on.", "Do the same to D, O and G."]},
  "challenge": {"pen": true, "iseb": true, "type": "text", "year": 7, "prompt": "If CAT is written BZS, how is ZEBRA written?",
            "hints": ["Compare C with B: is the code going forwards or backwards?", "Every letter moves 1 back. What comes before A?", "Before A, go round to Z."]}
}'::jsonb;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q8' then v_new else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || '{"q8": "HKUJ", "q8.steps": "EPH", "q8.challenge": "YDAQZ"}'::jsonb where assignment_id = v_a;
  insert into public.visuals (title, kind, params, note) values ('Alphabet shift: 2 on', 'alphabet', '{"word": "CAT", "shift": 2}'::jsonb, 'CAT becomes ECV: every letter moves 2 on.') returning id into v_vis;
  delete from public.visual_links where assignment_id = v_a and question_id = 'q8';
  insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) values (v_a, 'q8', v_vis, 0);
end $do$;
