-- Lesson 2 Q22: core sorts 8 mixtures into 4 ways of separating (no 50-50); challenge gaps are science keywords
-- (dissolves, particles, mass) with near-miss word banks, instead of filler like "spread between".
create table if not exists backup.assignments_202612161520 as select * from public.assignments where id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
create table if not exists backup.assignment_keys_202612161520 as select * from public.assignment_keys where assignment_id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
update public.assignments set questions = (select jsonb_agg(case when e ->> 'id' = 'q25' then e || '{
  "prompt": "How would you get the solid back out of each mixture? Sort them.",
  "widget": {"kind": "sort", "groups": ["Filter", "Evaporate", "Magnet", "Sieve"], "items": ["sand in water", "iron filings mixed with sand", "salt in water", "pebbles mixed with sand", "chalk in water", "dried peas mixed with flour", "sugar in water", "iron filings mixed with flour"]},
  "hints": ["Ask about each one: does it dissolve? Is it magnetic? Are the bits much bigger than the rest?", "Dissolved solids go straight through a filter, so only evaporating gets them back.", "Iron is magnetic. Pebbles and peas are too big to fit through the holes in a sieve."],
  "challenge": {"pen": true, "iseb": true, "type": "text", "year": 6,
    "prompt": "23 g of salt is stirred into 185 g of water until it disappears. Predict the mass of the salty water, then explain it in three steps.",
    "widget": {"kind": "fill", "text": "1. When salt is stirred into water, it {0}. 2. It splits into tiny {1}, far too small to see, which fit in the gaps in the water. 3. Nothing leaves the beaker, so the {2} stays the same.",
      "choices": [["dissolves", "melts", "evaporates", "disappears"], ["particles", "crystals", "bubbles", "drops"], ["mass", "volume", "temperature", "colour"]],
      "predict": {"label": "the mass of the salty water, in grams", "unit": "g"}},
    "hints": ["Melting needs heat. What happens to a solid when it mixes into water?", "Use the zoom slider in the visual: what is the salt made of?", "Look at the scale: which measurement didn''t change?"]}}'::jsonb else e end order by o)
  from jsonb_array_elements(questions) with ordinality t(e, o)) where id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
update public.assignment_keys set answers = answers || '{"q25": "Filter: chalk in water, sand in water; Evaporate: salt in water, sugar in water; Magnet: iron filings mixed with flour, iron filings mixed with sand; Sieve: dried peas mixed with flour, pebbles mixed with sand", "q25.challenge": "208; dissolves, particles, mass"}'::jsonb
 where assignment_id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
