-- Practice live lessons (11 Dec 2026): William rehearses a live lesson with "View as ZiChen" in a second tab.
-- A practice session is answered by the tutor's preview tab, never counts in the pupil's stats,
-- and the pupil's dashboard ignores it. Additive: one column, topic_stats skips practice sessions.

alter table public.live_sessions add column practice boolean not null default false;

create or replace function public.topic_stats(p_student uuid)
returns table (
  topic_key text, subject text, answered integer, correct integer,
  game_answered integer, work_answered integer, avg_ms integer, recent_answered integer, recent_correct integer, last_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with allowed as (
    select 1 where p_student = (select auth.uid()) or private.is_tutor()
  ),
  rows as (
    select g.topic_key, g.subject, g.correct, g.ms, 'game' as src, g.created_at as at
      from public.game_answers g, allowed
     where g.student_id = p_student
    union all
    select q ->> 'topic', coalesce(a.subject, ''), (t.marked -> (q ->> 'id') ->> 'correct')::boolean,
           nullif(t.timings ->> (q ->> 'id'), '')::integer, 'work', t.finished_at
      from public.attempts t
      join public.assignments a on a.id = t.assignment_id
      cross join lateral jsonb_array_elements(a.questions) q
      cross join allowed
     where t.student_id = p_student and t.finished_at is not null and q ? 'topic'
       and (t.marked -> (q ->> 'id') ->> 'correct') is not null
    union all
    select r.topic_key, '', r.correct, r.ms, 'work', r.submitted_at
      from public.live_responses r
      join public.live_sessions s on s.id = r.session_id
      cross join allowed
     where s.student_id = p_student and not s.practice and r.correct is not null and r.topic_key is not null
  ),
  ranked as (
    select r.*, row_number() over (partition by r.topic_key order by r.at desc) as rn from rows r
  )
  select topic_key, max(subject), count(*)::integer, count(*) filter (where correct)::integer,
         count(*) filter (where src = 'game')::integer, count(*) filter (where src = 'work')::integer,
         avg(ms)::integer, count(*) filter (where rn <= 10)::integer, count(*) filter (where rn <= 10 and correct)::integer, max(at)
    from ranked
   group by topic_key;
$$;
revoke execute on function public.topic_stats(uuid) from public, anon;
grant execute on function public.topic_stats(uuid) to authenticated;

