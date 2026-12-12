-- Lesson 1 science (Q25-Q36): label each version with the year its topic is taught, not the Y4/Y5/Y6 ladder
-- (William, 12 Dec). A version only differs from its topic's year when its content clearly belongs to a later stage.
-- Backups: backup.assignments_202612121107, backup.bank_questions_202612121107. Rollback file alongside.
create table if not exists backup.assignments_202612121107 as select * from public.assignments where id = '256f6191-5c10-4190-81e4-acbd56be9439';
create table if not exists backup.bank_questions_202612121107 as table public.bank_questions;

create temp table sy(n int, s int, c int, h int) on commit drop;
insert into sy values
(25,5,5,5),  -- forces: Year 5
(26,5,5,5),  -- gravity and weight: Year 5
(27,4,4,7),  -- sound: Year 4; sound needing particles (no sound in space) is KS3
(28,3,3,6),  -- light sources and shadows: Year 3; how we see objects: Year 6
(29,4,4,6),  -- conductors and circuits: Year 4; bulbs in series: Year 6
(30,5,5,5),  -- Earth, Sun and Moon: Year 5
(31,4,4,4),  -- states of matter, evaporation, condensation: Year 4
(32,5,5,5),  -- dissolving and separating mixtures: Year 5
(33,4,4,4),  -- food chains: Year 4
(34,6,6,6),  -- heart, lungs and exercise: Year 6
(35,3,3,7),  -- what plants need: Year 3; carbon dioxide for food (photosynthesis) is KS3
(36,5,5,5);  -- planning fair tests: Years 5-6

update public.assignments a set questions = (
  select jsonb_agg(case when sy.n is null then x.q else
    x.q || jsonb_build_object('year', sy.c,
      'steps', (x.q->'steps') || jsonb_build_object('year', sy.s),
      'challenge', (x.q->'challenge') || jsonb_build_object('year', sy.h)) end order by x.i)
  from jsonb_array_elements(a.questions) with ordinality x(q, i) left join sy on sy.n = x.i)
where a.id = '256f6191-5c10-4190-81e4-acbd56be9439';

update public.bank_questions b set year_core = sy.c,
  steps = b.steps || jsonb_build_object('year', sy.s),
  challenge = b.challenge || jsonb_build_object('year', sy.h),
  years = (select array_agg(distinct y order by y) from unnest(array[sy.s, sy.c, sy.h]) y)::smallint[]
from sy where b.id = 'Q' || lpad(sy.n::text, 4, '0');
