-- Lesson 2 Q23 (reversible changes): core = sort six changes into Reversible / Irreversible; Steps unchanged (chocolate);
-- Challenge = sealed vinegar + bicarbonate under a balloon: predict the mass (312 g), then explain. Adds a balloon-on-a-scale visual.
create table if not exists backup.assignments_202612152320 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152320 as
  select k.* from public.assignment_keys k join backup.assignments_202612152320 b on b.id = k.assignment_id;
do $do$
declare v_a uuid; v_v uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q26' then (e - 'bank_id' - 'options') || '{
      "type": "text", "pen": false,
      "prompt": "Sort these changes. Which can be reversed, and which can''t?",
      "widget": {"kind": "sort", "groups": ["Reversible", "Irreversible"], "items": ["melting chocolate", "baking a cake", "dissolving salt", "a nail rusting", "freezing water", "burning a match"]},
      "hints": ["Ask: could I get back exactly what I started with?", "Dissolved salt comes back if the water evaporates.", "Rust is a new material, not dirt: you can''t turn it back into iron."],
      "challenge": {"pen": true, "iseb": true, "type": "text", "year": 6,
        "prompt": "Vinegar and bicarbonate of soda are sealed in a bottle with a balloon over the top. Together they weigh 312 g. It fizzes and the balloon blows up. Predict the mass now, then explain.",
        "widget": {"kind": "fill", "text": "The balloon fills with a {0} that was {1}, so the change is {2}.",
          "choices": [["gas", "liquid", "solid"], ["made new", "already in the bottle", "sucked in from the room"], ["irreversible", "reversible"]],
          "predict": {"label": "the mass after the fizzing", "unit": "g"}},
        "hints": ["Can anything get in or out of the sealed bottle and balloon?", "The bubbles are a gas that wasn''t there before.", "Nothing escapes, so the mass is still 312 g."]}}'::jsonb else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || jsonb_build_object(
    'q26', 'Reversible: dissolving salt, freezing water, melting chocolate; Irreversible: a nail rusting, baking a cake, burning a match',
    'q26.challenge', '312; gas, made new, irreversible') where assignment_id = v_a;
  insert into public.visuals (title, kind, params, note)
    values ('Sealed fizz on a scale', 'balloon', '{"mass": 312}'::jsonb, 'Predict first, then reveal: a new gas is made, but nothing escapes.')
    returning id into v_v;
  insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) values (v_a, 'q26', v_v, 0);
end $do$;
