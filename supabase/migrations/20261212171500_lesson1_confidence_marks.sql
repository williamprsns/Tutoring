-- Lesson 1 (session 632e5419): fill confidence marks William didn't set, from his answers.
-- Red: core/steps version wrong. Amber: challenge wrong, or right but slowest version over 45 s. Green: right within 45 s.
-- Never overwrites a mark William set (q4 stays as he marked it).
create table backup.live_marks_202612121715 as table public.live_marks;
with r as (
  select split_part(question_key,'.',1) q, coalesce(nullif(split_part(question_key,'.',2),''),'core') v, correct, ms
  from public.live_responses where session_id='632e5419-da67-484e-83b2-8b27c8d6dd92' and correct is not null
), g as (
  select q, bool_and(correct) all_ok, bool_or(not correct and v in ('core','steps')) base_wrong,
         bool_or(not correct and v = 'challenge') ch_wrong, count(*) filter (where v<>'challenge') nbase,
         min(ms) filter (where correct) fastest_ok
  from r group by q
)
insert into public.live_marks (session_id, question_id, rag, updated_at)
select '632e5419-da67-484e-83b2-8b27c8d6dd92', q,
  case when base_wrong or (nbase = 0 and not all_ok) then 'red' when ch_wrong then 'amber' when fastest_ok <= 45000 then 'green' else 'amber' end, now()
from g
on conflict (session_id, question_id) do nothing;
