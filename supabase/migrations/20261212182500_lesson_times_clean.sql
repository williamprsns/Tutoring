-- Times: a question's time is when he first got it right (or his first answer), not his last repeat Submit.
-- Averages leave out anything over 5 minutes, which is time spent talking it through, not answering.
create table if not exists backup.live_responses_202612121825 as table public.live_responses;

update public.live_responses r set ms = f.ms
  from (select distinct on (session_id, question_key) session_id, question_key, ms
          from public.live_answer_log order by session_id, question_key, (correct is true) desc, at) f
 where f.session_id = r.session_id and f.question_key = r.question_key
   and r.session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92' and r.ms is distinct from f.ms;

do $do$
declare d text;
begin
  d := pg_get_functiondef('public.topic_stats'::regproc);
  d := replace(d, 'avg(ms)::integer', 'avg(ms) filter (where ms <= 300000)::integer');
  execute d;
  -- Pressing Submit again with the same answer no longer resets his time.
  d := pg_get_functiondef('public.live_answer'::regproc);
  d := replace(d, 'ms = case when p_final then excluded.ms else r.ms end',
                  'ms = case when p_final and private.ans_norm(coalesce(r.answer, '''')) is distinct from private.ans_norm(excluded.answer) then excluded.ms else r.ms end');
  d := replace(d, 'submitted_at = case when p_final then excluded.submitted_at else r.submitted_at end',
                  'submitted_at = case when p_final and private.ans_norm(coalesce(r.answer, '''')) is distinct from private.ans_norm(excluded.answer) then excluded.submitted_at else r.submitted_at end');
  execute d;
end $do$;
