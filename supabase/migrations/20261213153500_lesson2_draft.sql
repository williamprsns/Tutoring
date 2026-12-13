-- Lesson 2 as a DRAFT (hidden from ZiChen until William books it): warm-up, primes and factor trees,
-- verbal reasoning, geometry, new science (dissolving, reversible changes, life cycles, light, circuits), non-verbal reasoning.
-- Eight new science questions go into the bank first.
-- The id sequence had fallen behind Q0174 (ids added by hand); move it on so new questions don't collide.
select setval('public.bank_question_seq', greatest((select max(substr(id, 2)::int) from public.bank_questions), (select last_value from public.bank_question_seq)));

insert into public.bank_questions (subject, topic_key, years, year_core, type, prompt, options, answer, hints, steps, challenge, origin) values
('Science','science.materials','{4,5}'::smallint[],5,'choice','Sugar is stirred into warm water and seems to disappear. What has happened to it?',array['it has dissolved','it has melted','it has evaporated','it has gone for good']::text[],'it has dissolved',array['Is the sugar still there? Taste the water!','The sugar has spread out through the water.']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 4, "hints": ["Which one would vanish if you stirred it in?", "Think of the sea: it tastes of something.", "Sea water is salty."], "answer": "salt", "prompt": "Which of these dissolves in water?", "options": ["salt", "sand", "pebbles", "chalk"]}'::jsonb,'{"pen": false, "iseb": false, "type": "number", "year": 5, "hints": ["Does the salt stop weighing anything when it dissolves?", "Nothing is lost: the salt is still there.", "Add the two masses."], "answer": "220", "prompt": "You dissolve 20 g of salt in 200 g of water. What is the mass of the salty water, in grams?"}'::jsonb,'Lesson 2 draft: science 1'),
('Science','science.materials','{5}'::smallint[],5,'choice','Which of these changes can NOT be reversed?',array['baking a cake','melting chocolate','freezing water','dissolving sugar']::text[],'baking a cake',array['Can you get the starting materials back?','Could you turn a cake back into eggs and flour?']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 4, "hints": ["Did it go back to how it started?", "It went from solid to liquid and back to solid.", "A change you can undo is reversible."], "answer": "reversible", "prompt": "Melted chocolate sets hard again in the fridge. This shows the change is…", "options": ["reversible", "irreversible", "impossible", "dangerous"]}'::jsonb,'{"pen": false, "iseb": false, "type": "choice", "year": 5, "hints": ["What are the bubbles?", "The bubbles are a new gas that wasn''t there before.", "New materials mean you can''t go back."], "answer": "a new material, a gas, is made", "prompt": "Vinegar is poured onto bicarbonate of soda and it fizzes. Why is this an irreversible change?", "options": ["a new material, a gas, is made", "it gets colder", "it is a liquid", "it can be filtered"]}'::jsonb,'Lesson 2 draft: science 2'),
('Science','science.living','{4,5}'::smallint[],5,'choice','In a frog''s life cycle, what comes straight after frogspawn?',array['tadpole','froglet','adult frog','egg']::text[],'tadpole',array['Frogspawn is a jelly full of eggs.','What hatches out and swims with a tail?']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 4, "hints": ["It spins a chrysalis first.", "It comes out with colourful wings.", "It isn''t an insect that stings."], "answer": "butterfly", "prompt": "A caterpillar grows up to become a…", "options": ["butterfly", "bee", "beetle", "spider"]}'::jsonb,'{"pen": false, "iseb": false, "type": "choice", "year": 5, "hints": ["The larva is the caterpillar.", "The chrysalis comes after the caterpillar.", "It comes just before the adult."], "answer": "pupa", "prompt": "A butterfly''s life cycle has four stages: egg, larva, pupa and adult. Which stage is the chrysalis?", "options": ["pupa", "larva", "egg", "adult"]}'::jsonb,'Lesson 2 draft: science 3'),
('Science','science.plants','{4,5}'::smallint[],5,'choice','In a flower, which part makes the pollen?',array['stamen','petal','sepal','stem']::text[],'stamen',array['Pollen is the yellow dust in the middle of a flower.','It sits on the ends of thin stalks around the centre.']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 3, "hints": ["What sticks to a bee''s furry legs?", "It''s yellow dust.", "Bees carry it from flower to flower."], "answer": "pollen", "prompt": "Bees help flowers by carrying…", "options": ["pollen", "water", "soil", "sunlight"]}'::jsonb,'{"pen": false, "iseb": false, "type": "choice", "year": 5, "hints": ["Are any flowers or seeds involved?", "Only one parent plant is needed.", "One parent means asexual."], "answer": "asexual reproduction", "prompt": "A strawberry plant sends out runners that grow into new plants. This is…", "options": ["asexual reproduction", "sexual reproduction", "pollination", "germination"]}'::jsonb,'Lesson 2 draft: science 4'),
('Science','science.light','{3,6}'::smallint[],6,'choice','How do we see a book in a lit room?',array['light from a source bounces off the book into our eyes','light travels from our eyes to the book','the book gives out its own light','light goes round the book']::text[],'light from a source bounces off the book into our eyes',array['Can you see the book in a pitch-dark room?','Light needs to reach your eyes from the book.']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 3, "hints": ["A light source makes its own light.", "The Moon only reflects light.", "Which one shines by itself?"], "answer": "the Sun", "prompt": "Which of these is a light source?", "options": ["the Sun", "the Moon", "a mirror", "a bike reflector"]}'::jsonb,'{"pen": false, "iseb": false, "type": "choice", "year": 6, "hints": ["The puppet blocks more of the light when it''s nearer the torch.", "Try it with your hand and a torch!", "More light blocked means a bigger shadow."], "answer": "bigger", "prompt": "A shadow puppet is moved closer to the torch. Its shadow on the wall gets…", "options": ["bigger", "smaller", "the same", "it disappears"]}'::jsonb,'Lesson 2 draft: science 5'),
('Science','science.light','{3,6}'::smallint[],6,'choice','Why does a periscope need two mirrors?',array['to reflect light twice, over a wall and into your eye','to make things look bigger','to make more light','to turn the picture upside down']::text[],'to reflect light twice, over a wall and into your eye',array['Light travels in straight lines.','Light has to turn two corners to get from the top to your eye.']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 3, "hints": ["Which one lets no light through?", "Materials that let no light through are opaque.", "Which one can''t you see through at all?"], "answer": "cardboard", "prompt": "Which material makes the darkest shadow?", "options": ["cardboard", "clear glass", "tissue paper", "cling film"]}'::jsonb,'{"pen": false, "iseb": false, "type": "choice", "year": 3, "hints": ["Light travels in straight lines.", "It can''t go round corners.", "What happens when something blocks it?"], "answer": "can''t pass through an opaque object", "prompt": "A shadow forms because light…", "options": ["can''t pass through an opaque object", "bends round objects", "is soaked up by the air", "bounces off the air"]}'::jsonb,'Lesson 2 draft: science 6'),
('Science','science.electricity','{4,6}'::smallint[],6,'choice','Which change would make a bulb in a circuit brighter?',array['adding another cell','adding another bulb','opening the switch','using a plastic wire']::text[],'adding another cell',array['A cell (battery) pushes the electricity round.','More push means a brighter bulb.']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 4, "hints": ["Electricity needs a full loop.", "An open switch makes a gap.", "A gap breaks the loop."], "answer": "the circuit isn''t complete", "prompt": "Why won''t the bulb light when the switch is open?", "options": ["the circuit isn''t complete", "the battery is empty", "the bulb is broken", "there are too many wires"]}'::jsonb,'{"pen": false, "iseb": false, "type": "number", "year": 6, "hints": ["Cells in a row add their voltages.", "1.5 + 1.5 + 1.5", "Or 3 × 1.5."], "answer": "4.5", "prompt": "Each cell gives 1.5 volts. How many volts do 3 cells in a row give?"}'::jsonb,'Lesson 2 draft: science 7'),
('Science','science.electricity','{4,6}'::smallint[],6,'choice','In a circuit diagram, what does a long line next to a short line stand for?',array['a cell','a bulb','a switch','a buzzer']::text[],'a cell',array['A bulb is drawn as a circle with a cross.','The long line is the positive end of a battery.']::text[],'{"pen": false, "iseb": false, "type": "choice", "year": 4, "hints": ["Conductors let electricity flow.", "Most conductors are metals.", "Which one is a metal?"], "answer": "aluminium foil", "prompt": "Which of these is a conductor?", "options": ["aluminium foil", "paper", "plastic", "wood"]}'::jsonb,'{"pen": false, "iseb": false, "type": "choice", "year": 6, "hints": ["What gives the push in a circuit?", "A weaker push means a quieter buzzer.", "Cells run down over time."], "answer": "the cell is running low", "prompt": "A buzzer in a circuit is quieter than it was last week. What is the most likely reason?", "options": ["the cell is running low", "the wires are too short", "the switch is closed", "there are two cells"]}'::jsonb,'Lesson 2 draft: science 8')
;

do $do$
declare
  v_student uuid := '866c1e68-aa63-4c45-abff-99944dc36226';
  v_lesson uuid; v_assign uuid;
  v_ids text[];
  v_sci text[];
begin
  select array_agg(id order by origin) into v_sci from public.bank_questions where origin like 'Lesson 2 draft: science %';
  -- order: warm-up, primes (6), verbal reasoning (9), geometry (8), science (8), non-verbal reasoning (8) = 40
  v_ids := array['Q0169',
    'Q0170','Q0171','Q0172','Q0173','Q0174','Q0127',
    'Q0024','Q0038','Q0039','Q0040','Q0041','Q0042','Q0043','Q0044','Q0045',
    'Q0084','Q0094','Q0110','Q0072','Q0086','Q0085','Q0090','Q0089']
    || v_sci
    || array['Q0046','Q0047','Q0048','Q0049','Q0050','Q0051','Q0052','Q0053'];

  insert into public.lessons (student_id, title, starts_at, ends_at, focus, meet_url, mode, status)
  values (v_student, 'Lesson 2: Primes, shapes and reasoning', '2026-12-19 15:00:00+00', '2026-12-19 16:30:00+00',
          'Primes and factor trees, angles and area, some new science, and our first verbal and non-verbal reasoning',
          'https://meet.google.com/whb-pxyi-juu', 'online', 'draft')
  returning id into v_lesson;

  insert into public.lesson_notes (lesson_id, notes) values (v_lesson,
'Draft written from Lesson 1. 40 questions; we won''t finish them all, and anything left carries over.
1. Warm-up (Q1): invent anything. Easier: a weekend you enjoyed. Harder: invent a sport and its rules.
2. Primes and factor trees (Q2 to Q7): the weak spot last time. Test 2, 3, 5 and 7 only; draw the tree for 60.
3. Verbal reasoning (Q8 to Q16): letter codes and word logic, not reached in Lesson 1.
4. Geometry (Q17 to Q24): angles in triangles and quadrilaterals, area and perimeter, polygons.
5. Science (Q25 to Q32), all new: dissolving and mass, reversible changes, life cycles, pollination, light and shadows, circuits.
6. Non-verbal reasoning (Q33 to Q40): nets, rotations and reflections, not reached in Lesson 1.');

  insert into public.lesson_topics (lesson_id, skill_id, position)
  select v_lesson, s.id, row_number() over (order by array_position(array['interview.speaking','maths.primes','maths.hcf-lcm','reasoning.codes','maths.angles','maths.area','maths.polygons','maths.triangles','science.materials','science.living','science.plants','science.light','science.electricity','reasoning.spatial'], s.topic_key))
    from public.skills s
   where s.student_id = v_student and s.topic_key = any(array['interview.speaking','maths.primes','maths.hcf-lcm','reasoning.codes','maths.angles','maths.area','maths.polygons','maths.triangles','science.materials','science.living','science.plants','science.light','science.electricity','reasoning.spatial']);

  insert into public.assignments (student_id, kind, title, subject, instructions, questions, lesson_id, points)
  select v_student, 'practice', 'Primes, shapes and reasoning', 'Maths, science and reasoning',
         'We''ll do this together in our lesson. Say your thinking out loud, and have a go at every question, even if it''s a guess.',
         jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
           'id', 'q' || o.n, 'prompt', b.prompt, 'type', b.type,
           'options', case when b.type = 'choice' then to_jsonb(b.options) end,
           'topic', b.topic_key, 'hints', case when cardinality(b.hints) > 0 then to_jsonb(b.hints) end,
           'pic', b.pic, 'pen', b.pen, 'marks', 1, 'bank_id', b.id, 'year', b.year_core,
           'iseb', case when b.iseb_core then true end,
           'steps', b.steps - 'answer', 'challenge', b.challenge - 'answer')) order by o.n),
         v_lesson, 40
    from unnest(v_ids) with ordinality o(bid, n) join public.bank_questions b on b.id = o.bid
  returning id into v_assign;

  insert into public.assignment_keys (assignment_id, answers)
  select v_assign, jsonb_object_agg(k, v) from (
    select 'q' || o.n as k, b.answer as v from unnest(v_ids) with ordinality o(bid, n) join public.bank_questions b on b.id = o.bid where b.answer <> ''
    union all select 'q' || o.n || '.steps', b.steps ->> 'answer' from unnest(v_ids) with ordinality o(bid, n) join public.bank_questions b on b.id = o.bid where b.steps ->> 'answer' is not null
    union all select 'q' || o.n || '.challenge', b.challenge ->> 'answer' from unnest(v_ids) with ordinality o(bid, n) join public.bank_questions b on b.id = o.bid where b.challenge ->> 'answer' is not null) x;

  insert into public.visual_links (assignment_id, question_id, visual_id, sort_order)
  select v_assign, 'q' || o.n, v.visual_id, v.sort_order
    from unnest(v_ids) with ordinality o(bid, n) join public.bank_question_visuals v on v.question_id = o.bid;

  if (select jsonb_array_length(questions) from public.assignments where id = v_assign) <> 40 then raise exception 'expected 40 questions'; end if;
end $do$;
