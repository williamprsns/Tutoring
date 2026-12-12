-- PhET simulations as recommended visuals on the bank questions they genuinely help with (William's task 3, 12 Dec).
-- Additive: inserts links only, skipping any that already exist; each goes after the question's own visuals.
-- Also adds one drawn visual: "Angles in a triangle" (kind triangle), linked to the triangle-angle questions.
-- Backup taken first: backup.bank_question_visuals_202612120105.
insert into public.visuals (title, kind, params, note)
select 'Angles in a triangle', 'triangle', '{"a": 47, "b": 68}'::jsonb, 'Drawn to scale; change the two angles to fit the question'
where not exists (select 1 from public.visuals where kind = 'triangle' and title = 'Angles in a triangle');

with wanted(qid, slug) as (values
  ('Q0014','equality-explorer'),('Q0098','equality-explorer'),('Q0142','equality-explorer'),('Q0144','equality-explorer'),
  ('Q0015','equality-explorer'),('Q0069','equality-explorer'),('Q0080','equality-explorer'),('Q0143','equality-explorer'),
  ('Q0145','equality-explorer'),('Q0146','equality-explorer'),('Q0147','equality-explorer'),
  ('Q0018','area-builder'),('Q0072','area-builder'),('Q0086','area-builder'),('Q0091','area-builder'),('Q0092','area-builder'),('Q0093','area-builder'),('Q0111','area-builder'),
  ('Q0013','area-model-multiplication'),
  ('Q0007','build-a-fraction'),('Q0060','build-a-fraction'),('Q0118','build-a-fraction'),('Q0126','build-a-fraction'),
  ('Q0019','ratio-and-proportion'),('Q0071','ratio-and-proportion'),('Q0162','ratio-and-proportion'),('Q0163','ratio-and-proportion'),('Q0167','ratio-and-proportion'),
  ('Q0020','ratio-and-proportion'),('Q0164','ratio-and-proportion'),
  ('Q0025','forces-and-motion-basics'),('Q0099','forces-and-motion-basics'),('Q0104','forces-and-motion-basics'),('Q0105','forces-and-motion-basics'),
  ('Q0141','forces-and-motion-basics'),('Q0102','forces-and-motion-basics'),('Q0106','forces-and-motion-basics'),
  ('Q0027','waves-intro'),('Q0154','waves-intro'),('Q0155','waves-intro'),('Q0156','waves-intro'),('Q0160','waves-intro'),
  ('Q0029','circuit-construction-kit-dc'),('Q0031','states-of-matter-basics'),('Q0030','gravity-and-orbits')
), resolved as (
  select w.qid, v.id as visual_id from wanted w
  join public.visuals v on v.kind = 'phet' and v.params->>'slug' = w.slug
  join public.bank_questions q on q.id = w.qid
  union all
  select q.id, v.id from public.bank_questions q
  join public.visuals v on v.kind = 'triangle' and v.title = 'Angles in a triangle'
  where q.id in ('Q0017','Q0068','Q0084','Q0088','Q0139')
)
insert into public.bank_question_visuals (question_id, visual_id, sort_order)
select r.qid, r.visual_id, coalesce((select max(sort_order) + 1 from public.bank_question_visuals b where b.question_id = r.qid), 0)
from resolved r
where not exists (select 1 from public.bank_question_visuals b where b.question_id = r.qid and b.visual_id = r.visual_id);
