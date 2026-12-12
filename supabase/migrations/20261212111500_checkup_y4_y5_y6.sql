-- Lesson 1 (Big check-up): every question's Steps = Year 4, Core = Year 5, Challenge = Year 6 (William, 12 Dec).
-- Existing versions are reused where they fit that year; new ones were written where none did.
-- Backups: backup.assignments_202612121115, backup.assignment_keys_202612121115, backup.bank_questions_202612121115.
-- Rollback: supabase/rollbacks/20261212111500_checkup_y4_y5_y6.sql
create table if not exists backup.assignments_202612121115 as select * from public.assignments where id = '256f6191-5c10-4190-81e4-acbd56be9439';
create table if not exists backup.assignment_keys_202612121115 as select * from public.assignment_keys where assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439';
create table if not exists backup.bank_questions_202612121115 as table public.bank_questions;

create temp table rw_spec(n int, slot text, src text, lit jsonb) on commit drop;
insert into rw_spec values
(1,'steps','core',null),
(1,'core','challenge',null),
(1,'challenge',null,$j${"prompt": "Work out 48 + 37 × 2.", "type": "number", "hints": ["Multiplication comes before addition.", "37 × 2 = 74.", "Now 48 + 74."], "answer": "122", "pen": false}$j$::jsonb),
(2,'steps','core',null),
(2,'core','challenge',null),
(2,'challenge',null,$j${"prompt": "1,000,000 − 386,725", "type": "number", "hints": ["Count up from 386,725 to 387,000.", "Then 387,000 to 400,000, and 400,000 to 1,000,000.", "Add the jumps: 275 + 13,000 + 600,000."], "answer": "613275", "pen": true}$j$::jsonb),
(3,'steps','steps',null),
(3,'core','core',null),
(3,'challenge','challenge',null),
(4,'steps','steps',null),
(4,'core','core',null),
(4,'challenge','challenge',null),
(5,'steps',null,$j${"prompt": "Start at 2 and count back 6. Where do you land?", "type": "number", "hints": ["Count back to 0 first: that's 2 steps.", "You have 4 more steps to go.", "Below zero, the numbers are negative."], "answer": "-4", "pen": false}$j$::jsonb),
(5,'core','steps',null),
(5,'challenge','core',null),
(6,'steps','core',null),
(6,'core',null,$j${"prompt": "What is 3/8 of 4 kg, in grams?", "type": "number", "hints": ["Change 4 kg into grams: 4,000 g.", "Find 1/8 of 4,000 g.", "Then take 3 of those eighths."], "answer": "1500", "pen": false}$j$::jsonb),
(6,'challenge','challenge',null),
(7,'steps','steps',null),
(7,'core',null,$j${"prompt": "Which fraction is equivalent to 3/5?", "type": "choice", "hints": ["Multiply the top and bottom by the same number.", "3/5 = 6/10. Keep going.", "Try × 4: 3 × 4 and 5 × 4."], "answer": "12/20", "pen": false, "options": ["9/12", "6/15", "12/20", "15/20"]}$j$::jsonb),
(7,'challenge','core',null),
(8,'steps',null,$j${"prompt": "Write 7/10 as a decimal.", "type": "number", "hints": ["Tenths go just after the decimal point.", "7 tenths.", "0.?"], "answer": "0.7", "pen": false}$j$::jsonb),
(8,'core','core',null),
(8,'challenge','challenge',null),
(9,'steps',null,$j${"prompt": "A £40 hockey stick has a quarter off. How much is taken off, in pounds?", "type": "number", "hints": ["A quarter means divide into 4 equal parts.", "40 ÷ 4.", "That's the amount taken off."], "answer": "10", "pen": false}$j$::jsonb),
(9,'core','steps',null),
(9,'challenge','core',null),
(10,'steps',null,$j${"prompt": "Which is largest?", "type": "choice", "hints": ["Turn each one into tenths.", "1/2 = 0.5 and 3/10 = 0.3.", "Now compare."], "answer": "0.8", "pen": false, "options": ["1/2", "0.3", "0.8", "3/10"]}$j$::jsonb),
(10,'core','steps',null),
(10,'challenge','core',null),
(11,'steps',null,$j${"prompt": "Which of these is a multiple of 7?", "type": "choice", "hints": ["Count in 7s: 7, 14, 21…", "Keep going: 28, 35…", "Which one do you reach?"], "answer": "42", "pen": false, "options": ["45", "42", "24", "57"]}$j$::jsonb),
(11,'core','core',null),
(11,'challenge','challenge',null),
(12,'steps','steps',null),
(12,'core','core',null),
(12,'challenge','challenge',null),
(13,'steps',null,$j${"prompt": "What is 9 × 9?", "type": "number", "hints": ["Use your 9 times table.", "10 × 9 = 90.", "Take away one 9."], "answer": "81", "pen": false}$j$::jsonb),
(13,'core','core',null),
(13,'challenge',null,$j${"prompt": "Work out 15² − 5 × 20.", "type": "number", "hints": ["Do the square and the multiplication first.", "15² = 225 and 5 × 20 = 100.", "225 − 100."], "answer": "125", "pen": false}$j$::jsonb),
(14,'steps',null,$j${"prompt": "□ + 17 = 41. What is □?", "type": "number", "hints": ["What do you add to 17 to make 41?", "Count up from 17 to 20, then to 41.", "3 + 21."], "answer": "24", "pen": false}$j$::jsonb),
(14,'core',null,$j${"prompt": "3 × □ + 4 = 25. What is □?", "type": "number", "hints": ["Undo the + 4 first: 25 − 4.", "That's 21, so 3 × □ = 21.", "21 ÷ 3."], "answer": "7", "pen": false}$j$::jsonb),
(14,'challenge',null,$j${"prompt": "2x + 5 = 23. What is x?", "type": "number", "hints": ["Take 5 from both sides.", "2x = 18.", "Divide by 2."], "answer": "9", "pen": false}$j$::jsonb),
(15,'steps','steps',null),
(15,'core',null,$j${"prompt": "I think of a number, take away 8, then multiply by 3. I get 27. What was my number?", "type": "number", "hints": ["Work backwards from 27.", "Undo the × 3 first: 27 ÷ 3 = 9.", "Now undo the − 8."], "answer": "17", "pen": false}$j$::jsonb),
(15,'challenge','core',null),
(16,'steps',null,$j${"prompt": "Next number: 3, 7, 11, 15, …", "type": "number", "hints": ["What's added each time?", "It's + 4.", "15 + 4."], "answer": "19", "pen": false}$j$::jsonb),
(16,'core','core',null),
(16,'challenge','challenge',null),
(17,'steps',null,$j${"prompt": "Which of these angles is obtuse?", "type": "choice", "hints": ["An obtuse angle is bigger than a right angle.", "A right angle is 90°.", "Which one is more than 90°?"], "answer": "120°", "pen": false, "options": ["45°", "90°", "120°", "30°"]}$j$::jsonb),
(17,'core',null,$j${"prompt": "Two angles on a straight line. One is 47°. What is the other, in degrees?", "type": "number", "hints": ["Angles on a straight line add up to 180°.", "180 − 47.", "Check: do they add to 180?"], "answer": "133", "pen": false}$j$::jsonb),
(17,'challenge','core',null),
(18,'steps',null,$j${"prompt": "What is the perimeter of a rectangle 6 cm by 4 cm, in cm?", "type": "number", "hints": ["Perimeter is the distance all the way round.", "6 + 4 + 6 + 4.", "Or (6 + 4) × 2."], "answer": "20", "pen": false}$j$::jsonb),
(18,'core','core',null),
(18,'challenge','challenge',null),
(19,'steps',null,$j${"prompt": "For every 2 red beads there are 3 blue beads. If there are 4 red beads, how many blue?", "type": "number", "hints": ["4 red is two lots of 2 red.", "So there are two lots of 3 blue.", "3 + 3."], "answer": "6", "pen": false}$j$::jsonb),
(19,'core',null,$j${"prompt": "A necklace has 2 red beads for every 3 blue beads. There are 12 red beads. How many blue beads?", "type": "number", "hints": ["How many groups of 2 red are in 12?", "12 ÷ 2 = 6 groups.", "Each group has 3 blue: 6 × 3."], "answer": "18", "pen": false}$j$::jsonb),
(19,'challenge','core',null),
(20,'steps','steps',null),
(20,'core',null,$j${"prompt": "A recipe for 4 people uses 300 g of flour. How much for 12 people, in grams?", "type": "number", "hints": ["How many times bigger is 12 than 4?", "12 is 3 lots of 4.", "300 × 3."], "answer": "900", "pen": false}$j$::jsonb),
(20,'challenge','core',null),
(21,'steps',null,$j${"prompt": "Add up these lap times: 42, 38, 40 and 44 seconds.", "type": "number", "hints": ["Pair them up: 42 + 38 and 40 + 44.", "80 and 84.", "80 + 84."], "answer": "164", "pen": false}$j$::jsonb),
(21,'core',null,$j${"prompt": "Four equal laps take 172 seconds altogether. How many seconds is each lap?", "type": "number", "hints": ["Share 172 into 4 equal parts.", "Halve it, then halve again.", "172 → 86 → ?"], "answer": "43", "pen": true}$j$::jsonb),
(21,'challenge','core',null),
(22,'steps',null,$j${"prompt": "A swimmer does 50 m every 25 seconds. How many seconds for 200 m?", "type": "number", "hints": ["How many 50 m lengths are in 200 m?", "200 ÷ 50 = 4.", "4 × 25."], "answer": "100", "pen": false}$j$::jsonb),
(22,'core',null,$j${"prompt": "A swimmer swims 4 lengths of 25 m in 1 minute 40 seconds. How many seconds per length?", "type": "number", "hints": ["Change 1 minute 40 seconds into seconds.", "60 + 40 = 100 seconds.", "100 ÷ 4."], "answer": "25", "pen": false}$j$::jsonb),
(22,'challenge','steps',null),
(23,'steps',null,$j${"prompt": "A bag has 3 red and 5 blue counters. What fraction of the counters are red?", "type": "choice", "hints": ["How many counters altogether?", "3 + 5 = 8.", "Red out of all of them."], "answer": "3/8", "pen": false, "options": ["3/5", "3/8", "5/8", "1/3"]}$j$::jsonb),
(23,'core',null,$j${"prompt": "A bag has 3 red, 5 blue and 2 green counters. What fraction are blue, in its simplest form?", "type": "choice", "hints": ["How many counters altogether?", "5 blue out of 10.", "Simplify 5/10."], "answer": "1/2", "pen": false, "options": ["5/8", "1/3", "1/2", "2/5"]}$j$::jsonb),
(23,'challenge',null,$j${"prompt": "A bag has 3 red and 5 blue counters. What percentage are red?", "type": "choice", "hints": ["What fraction are red?", "3/8. What is 1/8 as a percentage? 12.5%.", "3 × 12.5."], "answer": "37.5%", "pen": false, "options": ["38%", "37.5%", "30%", "3.8%"]}$j$::jsonb),
(24,'steps','steps',null),
(24,'core','core',null),
(24,'challenge','challenge',null),
(25,'steps',null,$j${"prompt": "A push or a pull is called a…", "type": "choice", "hints": ["Pushing a door, pulling a sledge…", "Both make things move or stop.", "What's the science word?"], "answer": "force", "pen": false, "options": ["energy", "weight", "speed", "force"]}$j$::jsonb),
(25,'core',null,$j${"prompt": "A hockey ball rolls along the grass and stops. Which force stopped it?", "type": "choice", "hints": ["Is the grass rough or smooth?", "Rubbing between two surfaces…", "…slows things down."], "answer": "friction", "pen": false, "options": ["friction", "gravity", "magnetism", "upthrust"]}$j$::jsonb),
(25,'challenge',null,$j${"prompt": "A skydiver opens her parachute. Why does she slow down?", "type": "choice", "hints": ["What does a big parachute push against?", "More air pushes up on a bigger surface.", "Gravity doesn't switch off."], "answer": "air resistance increases", "pen": false, "options": ["air resistance increases", "gravity switches off", "her weight increases", "friction with the plane"]}$j$::jsonb),
(26,'steps',null,$j${"prompt": "What pulls things down towards the Earth?", "type": "choice", "hints": ["What makes a dropped ball fall?", "It pulls everything towards the Earth's centre.", "It begins with g."], "answer": "gravity", "pen": false, "options": ["gravity", "friction", "magnetism", "wind"]}$j$::jsonb),
(26,'core',null,$j${"prompt": "Force is measured in…", "type": "choice", "hints": ["It's named after a scientist.", "Isaac…", "Its symbol is N."], "answer": "newtons", "pen": false, "options": ["kilograms", "metres", "seconds", "newtons"]}$j$::jsonb),
(26,'challenge','core',null),
(27,'steps','steps',null),
(27,'core','core',null),
(27,'challenge','challenge',null),
(28,'steps','steps',null),
(28,'core','challenge',null),
(28,'challenge','core',null),
(29,'steps','steps',null),
(29,'core','core',null),
(29,'challenge','challenge',null),
(30,'steps',null,$j${"prompt": "Which of these is a star?", "type": "choice", "hints": ["A star makes its own light.", "Which one glows by itself?", "It's the closest star to us."], "answer": "the Sun", "pen": false, "options": ["the Sun", "the Moon", "Mars", "the Earth"]}$j$::jsonb),
(30,'core','core',null),
(30,'challenge','challenge',null),
(31,'steps','steps',null),
(31,'core','core',null),
(31,'challenge','challenge',null),
(32,'steps','steps',null),
(32,'core','core',null),
(32,'challenge','challenge',null),
(33,'steps','steps',null),
(33,'core','core',null),
(33,'challenge','challenge',null),
(34,'steps','steps',null),
(34,'core','core',null),
(34,'challenge','challenge',null),
(35,'steps','steps',null),
(35,'core','challenge',null),
(35,'challenge','core',null),
(36,'steps','steps',null),
(36,'core','core',null),
(36,'challenge','challenge',null),
(37,'steps','steps',null),
(37,'core','core',null),
(37,'challenge','challenge',null),
(38,'steps','steps',null),
(38,'core','core',null),
(38,'challenge','challenge',null),
(39,'steps','steps',null),
(39,'core','core',null),
(39,'challenge','challenge',null),
(40,'steps','steps',null),
(40,'core','core',null),
(40,'challenge','challenge',null),
(41,'steps','steps',null),
(41,'core','core',null),
(41,'challenge','challenge',null),
(42,'steps','steps',null),
(42,'core','core',null),
(42,'challenge','challenge',null),
(43,'steps',null,$j${"prompt": "Next number: 64, 32, 16, 8, …", "type": "number", "hints": ["How does each number change?", "It halves each time.", "Half of 8."], "answer": "4", "pen": false}$j$::jsonb),
(43,'core','core',null),
(43,'challenge','challenge',null),
(44,'steps','core',null),
(44,'core',null,$j${"prompt": "Amy is older than Ben. Cal is older than Amy. Dev is younger than Ben. Who is the oldest?", "type": "text", "hints": ["Put them in a line from oldest to youngest.", "Cal, then Amy, then Ben…", "Dev goes after Ben."], "answer": "Cal", "pen": false}$j$::jsonb),
(44,'challenge','challenge',null),
(45,'steps','core',null),
(45,'core','challenge',null),
(45,'challenge',null,$j${"prompt": "If A = 1, B = 2 … Z = 26, what is SWIM? Add the letter numbers.", "type": "number", "hints": ["S = 19 and W = 23.", "I = 9 and M = 13.", "19 + 23 + 9 + 13."], "answer": "64", "pen": true}$j$::jsonb),
(46,'steps','steps',null),
(46,'core','core',null),
(46,'challenge','challenge',null),
(47,'steps','steps',null),
(47,'core','core',null),
(47,'challenge','challenge',null),
(48,'steps','steps',null),
(48,'core','core',null),
(48,'challenge','challenge',null),
(49,'steps','steps',null),
(49,'core','core',null),
(49,'challenge','challenge',null),
(50,'steps','steps',null),
(50,'core','core',null),
(50,'challenge','challenge',null),
(51,'steps','steps',null),
(51,'core','core',null),
(51,'challenge','challenge',null),
(52,'steps','core',null),
(52,'core',null,$j${"prompt": "Opposite faces of a dice add to 7. You can see faces 1, 2 and 3. What do the three faces you can't see add up to?", "type": "number", "hints": ["Find the face opposite each one you can see.", "Opposite 1 is 6, opposite 2 is 5…", "…opposite 3 is 4. Add them."], "answer": "15", "pen": false}$j$::jsonb),
(52,'challenge','challenge',null),
(53,'steps','steps',null),
(53,'core','core',null),
(53,'challenge','challenge',null);

create temp table rw_old on commit drop as
select o.n::int, o.q, k.answers
from public.assignments a cross join lateral jsonb_array_elements(a.questions) with ordinality o(q, n)
join public.assignment_keys k on k.assignment_id = a.id where a.id = '256f6191-5c10-4190-81e4-acbd56be9439';

-- each existing version as an object, plus its answer
create temp table rw_ver on commit drop as
select n, 'core'::text slot,
  jsonb_strip_nulls(jsonb_build_object('prompt', q->'prompt', 'type', q->'type', 'options', q->'options', 'hints', q->'hints', 'pic', q->'pic', 'pen', q->'pen')) obj,
  answers->>('q' || n) ans from rw_old
union all select n, 'steps', (q->'steps') - 'year' - 'iseb', answers->>('q' || n || '.steps') from rw_old where q ? 'steps'
union all select n, 'challenge', (q->'challenge') - 'year' - 'iseb', answers->>('q' || n || '.challenge') from rw_old where q ? 'challenge';

create temp table rw_new on commit drop as
select s.n, s.slot,
  coalesce(v.obj, s.lit - 'answer') || jsonb_build_object('year', case s.slot when 'steps' then 4 when 'core' then 5 else 6 end) obj,
  coalesce(v.ans, s.lit->>'answer') ans
from rw_spec s left join rw_ver v on v.n = s.n and v.slot = s.src;

do $$ begin
  if (select count(*) from rw_new where obj->>'prompt' is null) > 0 then raise exception 'missing version'; end if;
  if (select count(*) from rw_new) <> 159 then raise exception 'expected 159 versions'; end if;
end $$;

-- rebuild each question: core fields at top level, Steps and Challenge nested, linked to its bank entry
create temp table rw_q on commit drop as
select o.n,
  (o.q - 'prompt' - 'type' - 'options' - 'hints' - 'pic' - 'pen' - 'steps' - 'challenge' - 'year')
  || (c.obj - 'year')
  || jsonb_build_object('year', 5, 'bank_id', 'Q' || lpad(o.n::text, 4, '0'), 'steps', s.obj, 'challenge', h.obj) q,
  c.ans ca, s.ans sa, h.ans ha
from rw_old o
join rw_new c on c.n = o.n and c.slot = 'core'
join rw_new s on s.n = o.n and s.slot = 'steps'
join rw_new h on h.n = o.n and h.slot = 'challenge';

update public.assignments set questions = (select jsonb_agg(q order by n) from rw_q) where id = '256f6191-5c10-4190-81e4-acbd56be9439';

update public.assignment_keys k set answers = (
  select jsonb_object_agg(key, val) from (
    select 'q' || n key, ca val from rw_q where ca is not null
    union all select 'q' || n || '.steps', sa from rw_q where sa is not null
    union all select 'q' || n || '.challenge', ha from rw_q where ha is not null) x)
  || (select coalesce(jsonb_object_agg(key, value), '{}') from jsonb_each(k.answers) where key !~ '^q[0-9]+(\.steps|\.challenge)?$')
where assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439';

-- keep the bank's Q0001-Q0053 the same as the check-up, with answers inside, and re-mark ISEB by the same rule
update public.bank_questions b set
  prompt = r.q->>'prompt', type = r.q->>'type',
  options = coalesce((select array_agg(x) from jsonb_array_elements_text(r.q->'options') x), '{}'),
  hints = coalesce((select array_agg(x) from jsonb_array_elements_text(r.q->'hints') x), '{}'),
  pic = r.q->>'pic', pen = coalesce((r.q->>'pen')::boolean, false),
  answer = coalesce(r.ca, ''), year_core = 5, years = '{4,5,6}',
  steps = (r.q->'steps') || jsonb_build_object('answer', r.sa, 'iseb', private.iseb_fits(b.subject, b.topic_key, 4)),
  challenge = (r.q->'challenge') || jsonb_build_object('answer', r.ha, 'iseb', private.iseb_fits(b.subject, b.topic_key, 6)),
  iseb_core = private.iseb_fits(b.subject, b.topic_key, 5)
from rw_q r where b.id = 'Q' || lpad(r.n::text, 4, '0');

-- copy the ISEB marks into the check-up questions too
update public.assignments a set questions = (
  select jsonb_agg(
    (x.q || jsonb_build_object('iseb', b.iseb_core))
    || jsonb_build_object('steps', (x.q->'steps') || jsonb_build_object('iseb', (b.steps->>'iseb')::boolean),
                          'challenge', (x.q->'challenge') || jsonb_build_object('iseb', (b.challenge->>'iseb')::boolean))
    order by x.n)
  from jsonb_array_elements(a.questions) with ordinality x(q, n) join public.bank_questions b on b.id = x.q->>'bank_id')
where a.id = '256f6191-5c10-4190-81e4-acbd56be9439';
