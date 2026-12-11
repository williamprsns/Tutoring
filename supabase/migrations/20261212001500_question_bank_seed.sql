-- Seed the question bank from every question built so far (backup.question_bank_zichen_20261211), check-up first.
-- Answers come from the tutor-only keys in that backup; nothing is copied into this file.

with yr(topic_key, years) as (values ('maths.mental','{5,6,7,8}'::smallint[]),('maths.place-value','{5,6}'::smallint[]),('maths.decimals','{5,6}'::smallint[]),('maths.negatives','{6,7}'::smallint[]),('maths.primes','{5,6}'::smallint[]),('maths.hcf-lcm','{6,7}'::smallint[]),('maths.powers','{5,6,7}'::smallint[]),('maths.fractions-of','{5,6}'::smallint[]),('maths.equivalent','{5,6}'::smallint[]),('maths.fdp','{6,7}'::smallint[]),('maths.percentages','{6,7}'::smallint[]),('maths.ordering','{5,6}'::smallint[]),('maths.ratio','{6,7}'::smallint[]),('maths.proportion','{6,7}'::smallint[]),('maths.algebra-one','{6,7}'::smallint[]),('maths.algebra-two','{7,8}'::smallint[]),('maths.sequences','{6,7}'::smallint[]),('maths.polygons','{5,6}'::smallint[]),('maths.triangles','{5,6}'::smallint[]),('maths.angles','{5,6,7}'::smallint[]),('maths.area','{5,6,7}'::smallint[]),('maths.time','{4,5}'::smallint[]),('maths.speed','{7,8}'::smallint[]),('maths.mean','{6,7}'::smallint[]),('maths.charts','{5,6}'::smallint[]),('maths.probability','{7,8}'::smallint[]),('reasoning.codes','{5,6}'::smallint[]),('reasoning.spatial','{5,6}'::smallint[]),('science.forces','{5,7}'::smallint[]),('science.weight','{5,7}'::smallint[]),('science.sound','{4,7}'::smallint[]),('science.light','{6,7}'::smallint[]),('science.electricity','{6,7}'::smallint[]),('science.space','{5,7}'::smallint[]),('science.materials','{4,7}'::smallint[]),('science.mixtures','{5,7}'::smallint[]),('science.living','{4,6}'::smallint[]),('science.body','{6,7}'::smallint[]),('science.plants','{5,7}'::smallint[]),('science.enquiry','{5,6,7,8}'::smallint[]),('interview.speaking','{5,6}'::smallint[]),('interview.thinking','{5,6}'::smallint[]),('english.writing','{5,6,7,8}'::smallint[])),
src as (
  select b.title, b.lesson_title, b.answers, q, ord
    from backup.question_bank_zichen_20261211 b
    cross join lateral jsonb_array_elements(b.questions) with ordinality as x(q, ord)
   where jsonb_typeof(b.questions) = 'array' and coalesce(q->>'prompt','') <> ''
),
dedup as (
  select distinct on (q->>'prompt') * from src
   order by q->>'prompt', (title = 'The big check-up') desc, ord
)
insert into public.bank_questions (subject, topic_key, years, type, prompt, options, answer, hints, pic, pen, steps, challenge, organic, origin)
select
  case split_part(coalesce(q->>'topic',''), '.', 1) when 'science' then 'Science' when 'reasoning' then 'Reasoning' when 'interview' then 'Interview' when 'english' then 'English' else 'Maths' end,
  nullif(q->>'topic',''),
  coalesce((select years from yr where yr.topic_key = q->>'topic'), '{}'),
  case when q->>'type' in ('choice','number','text') then q->>'type' else 'text' end,
  q->>'prompt',
  coalesce(array(select jsonb_array_elements_text(q->'options')), '{}'),
  coalesce(answers->>(q->>'id'), ''),
  coalesce(array(select jsonb_array_elements_text(q->'hints')), '{}'),
  q->>'pic',
  coalesce((q->>'pen')::boolean, false),
  case when q ? 'steps' then (q->'steps') || jsonb_build_object('answer', coalesce(answers->>((q->>'id') || '.steps'), '')) end,
  case when q ? 'challenge' then (q->'challenge') || jsonb_build_object('answer', coalesce(answers->>((q->>'id') || '.challenge'), '')) end,
  true,
  title || ' ' || (q->>'id')
from dedup
order by (title = 'The big check-up') desc, title, ord;
select count(*) total, count(*) filter (where answer = '') no_answer, count(steps) with_steps from public.bank_questions;

-- Visuals already recommended for the check-up questions follow them into the bank.
insert into public.bank_question_visuals (question_id, visual_id, sort_order)
select b.id, l.visual_id, l.sort_order from public.visual_links l
join public.bank_questions b on b.origin = 'The big check-up ' || l.question_id
where l.assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439'
on conflict do nothing;

-- Games each question could appear in, from its topic (same map as GAME_TOPICS in the app).
with g(game, topics) as (values
 ('swim-splits','{maths.decimals,maths.time,maths.mean,maths.speed,maths.place-value,maths.mental}'::text[]),
 ('polygon-hunter','{maths.polygons,maths.triangles,maths.angles,maths.area}'),
 ('hockey-forces','{science.forces,science.weight}'),
 ('fraction-cricket','{maths.fractions-of,maths.equivalent,maths.fdp,maths.percentages,maths.ordering}'),
 ('prime-time','{maths.primes,maths.hcf-lcm,maths.powers}'),
 ('balance-scales','{maths.algebra-one,maths.algebra-two}'),
 ('pattern-breaker','{maths.sequences,reasoning.codes}'),
 ('pitch-perfect','{science.sound}'),
 ('recipe-relay','{maths.ratio,maths.proportion}'))
update public.bank_questions b set games = coalesce((select array_agg(game) from g where b.topic_key = any(g.topics)), '{}') where games = '{}';
