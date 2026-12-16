-- Lesson 2 science polish: periscope challenge starts at the Sun (the bird isn't a light source); conductors Steps matches its topic.
create table if not exists backup.assignments_202612161535 as select * from public.assignments where id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
create table if not exists backup.assignment_keys_202612161535 as select * from public.assignment_keys where assignment_id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
update public.assignments set questions = (select jsonb_agg(case
  when e ->> 'id' = 'q30' then jsonb_set(jsonb_set(jsonb_set(e, '{challenge,prompt}', '"You use a periscope to see a bird over a wall on a sunny day. Put the path of the light in order, from where it starts."'::jsonb),
    '{challenge,widget,items}', '["your eye", "the bottom mirror", "the Sun", "the bird", "the top mirror"]'::jsonb),
    '{challenge,hints}', '["Light doesn''t come out of your eye: it goes into it.", "The bird isn''t a light source. Where does the light that hits it come from?", "Sun, then the bird, then two mirrors, then…"]'::jsonb)
  when e ->> 'id' = 'q32' then jsonb_set(e, '{steps}', '{"pen": false, "iseb": true, "type": "choice", "year": 4, "prompt": "Which of these is a conductor of electricity?", "options": ["aluminium foil", "a plastic ruler", "a wooden spoon", "a rubber band"], "hints": ["Conductors let electricity flow through them.", "Most metals are conductors."]}'::jsonb)
  else e end order by o) from jsonb_array_elements(questions) with ordinality t(e, o)) where id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
update public.assignment_keys set answers = answers || '{"q30.challenge": "the Sun → the bird → the top mirror → the bottom mirror → your eye", "q32.steps": "aluminium foil"}'::jsonb where assignment_id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
