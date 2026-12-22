-- Lesson 4 (22 Dec 2026): Q13 becomes "label the filtration diagram" instead of sorting mixtures, and always comes up
-- (no longer one of a pick-of-two with Q12). Q1 (invent a game) and the Meet room were set live just before; the
-- questions and keys from before both edits are in assignment_versions.
do $m$
declare a uuid := '32e3fba1-aa0a-456a-9780-732977599192'; nq jsonb; idx int;
  bank jsonb := '["beaker","conical flask","filter paper","filtrate","funnel","residue"]';
  sbank jsonb := '["clear water","filter paper","funnel","sand"]';
  cbank jsonb := '["filter paper","funnel","pure water","salt","salty water","sand"]';
begin
  nq := jsonb_build_object('id','q13','pen',false,'iseb',false,'loop',3,'type','text','year',5,'label','Filtration diagram','marks',1,
    'topic','science.mixtures','then_game','separation-station',
    'prompt','Sandy water is poured through a filter. Label the diagram, then explain to me how it works.',
    'hints', jsonb_build_array('Follow the water from top to bottom. What does it touch first, and where does it end up?',
      'The residue is what gets left behind (it stays, like a resident). The filtrate is what got through the filter.',
      'The container has sloping sides like a cone, so is it a beaker or a conical flask?'),
    'widget', jsonb_build_object('kind','fill','text','1. The cone-shaped holder is the {0}. 2. Lining it is the {1}, full of tiny holes. 3. The sand left behind is the {2}. 4. The liquid that gets through is the {3}. 5. It is caught in the {4}.',
      'choices', jsonb_build_array(bank,bank,bank,bank,bank),
      'diagram', jsonb_build_object('kind','filtration','spots', jsonb_build_array('funnel','paper','residue','filtrate','flask'))),
    'steps', jsonb_build_object('pen',false,'iseb',false,'type','text','year',4,
      'prompt','Sandy water is poured through a filter. Label the diagram.',
      'hints', jsonb_build_array('Which part would you hold? It''s shaped like a cone.','The paper has holes too tiny to see. Can a grain of sand fit through?','The sand stays at the top. What drips through?'),
      'widget', jsonb_build_object('kind','fill','text','1. The cone-shaped holder is the {0}. 2. Lining it is the {1}. 3. Left behind is the {2}. 4. Dripping through is the {3}.',
        'choices', jsonb_build_array(sbank,sbank,sbank,sbank),
        'diagram', jsonb_build_object('kind','filtration','spots', jsonb_build_array('funnel','paper','residue','filtrate')))),
    'challenge', jsonb_build_object('pen',false,'iseb',false,'type','text','year',6,
      'prompt','This time, sand and salt are both stirred into the water before it''s poured in. Label the diagram. What is really in the flask?',
      'hints', jsonb_build_array('What happened to the salt when it was stirred in?','Which is smaller: a hole in the paper, or a particle of dissolved salt?','If you tasted the liquid in the flask, what would it taste like?'),
      'widget', jsonb_build_object('kind','fill','text','1. The cone-shaped holder is the {0}. 2. Lining it is the {1}. 3. Left behind is the {2}. 4. In the flask is the {3}.',
        'choices', jsonb_build_array(cbank,cbank,cbank,cbank),
        'diagram', jsonb_build_object('kind','filtration','spots', jsonb_build_array('funnel','paper','residue','filtrate')))));
  update public.assignments x set questions = (
    select jsonb_agg(case q->>'id' when 'q13' then nq when 'q12' then q - 'pair' - 'then_game' else q end order by o)
    from jsonb_array_elements(x.questions) with ordinality t(q,o)) where x.id = a;
  update public.assignment_keys set answers = answers || jsonb_build_object(
    'q13','funnel, filter paper, residue, filtrate, conical flask',
    'q13.steps','funnel, filter paper, sand, clear water',
    'q13.challenge','funnel, filter paper, sand, salty water') where assignment_id = a;
end $m$;
