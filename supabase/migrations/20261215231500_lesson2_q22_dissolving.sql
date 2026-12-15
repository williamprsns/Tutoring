-- Lesson 2 Q22 (dissolving): Steps = old core (dissolved); core = sort mixtures into Filter / Evaporate;
-- Challenge = predict the mass (23 g salt + 185 g water = 208 g), then explain by filling gaps. Adds a dissolving-on-a-scale visual.
create table if not exists backup.assignments_202612152315 as
  select a.* from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
create table if not exists backup.assignment_keys_202612152315 as
  select k.* from public.assignment_keys k join backup.assignments_202612152315 b on b.id = k.assignment_id;
do $do$
declare v_a uuid; v_v uuid;
begin
  select a.id into v_a from public.assignments a join public.lessons l on l.id = a.lesson_id where l.title = 'Lesson 2: Primes, shapes and reasoning';
  update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q25' then (e - 'bank_id' - 'options') || jsonb_build_object(
      'type', 'text', 'pen', false,
      'prompt', 'You want to get the solid back out of each mixture. Which can you separate by filtering, and which only by evaporating the water?',
      'widget', '{"kind": "sort", "groups": ["Filter", "Evaporate"], "items": ["sand in water", "salt in water", "rice in water", "sugar in water", "chalk in water", "instant coffee in water"]}'::jsonb,
      'hints', '["A filter only catches bits big enough to see.", "Which solids dissolve? They pass straight through a filter.", "Dissolved solids: only evaporating the water gets them back."]'::jsonb,
      'steps', jsonb_build_object('pen', false, 'iseb', true, 'type', 'choice', 'year', 4,
        'prompt', e ->> 'prompt', 'options', e -> 'options', 'hints', '["It is still in the water, but too small to see.", "Melting needs heat and happens to a solid on its own."]'::jsonb),
      'challenge', '{"pen": true, "iseb": true, "type": "text", "year": 6,
        "prompt": "23 g of salt is stirred into 185 g of water until it disappears. Predict the mass of the salty water, then explain why.",
        "widget": {"kind": "fill", "text": "The salt has {0}. It is still there as tiny bits {1} the water particles, so the mass {2}.",
          "choices": [["dissolved", "melted", "evaporated"], ["spread between", "floating above", "gone from"], ["stays the same", "goes down", "goes up"]],
          "predict": {"label": "the mass of the salty water", "unit": "g"}},
        "hints": ["Has any salt actually left the beaker?", "Nothing is lost when something dissolves.", "185 + 23."]}'::jsonb) else e end order by o)
    from jsonb_array_elements(questions) with ordinality t(e, o)) where id = v_a;
  update public.assignment_keys set answers = answers || jsonb_build_object(
    'q25', 'Filter: chalk in water, rice in water, sand in water; Evaporate: instant coffee in water, salt in water, sugar in water',
    'q25.steps', answers ->> 'q25',
    'q25.challenge', '208; dissolved, spread between, stays the same') where assignment_id = v_a;
  insert into public.visuals (title, kind, params, note)
    values ('Dissolving on a scale', 'dissolve', '{"solute": 23, "water": 185, "what": "salt"}'::jsonb, 'Predict first, then reveal: the mass stays the same.')
    returning id into v_v;
  insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) values (v_a, 'q25', v_v, 0);
end $do$;
