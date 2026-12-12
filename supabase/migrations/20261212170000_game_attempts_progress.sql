-- Backups first (repo rule): the two tables this alters.
create table backup.game_answers_202612121700 as table public.game_answers;
create table backup.game_rounds_202612121700 as table public.game_rounds;

-- 1. Game attempts: each answer carries its attempt (round) id; a round can be saved unfinished when he leaves.
alter table public.game_answers add column if not exists round_id uuid;
alter table public.game_rounds add column if not exists finished boolean not null default true;
alter table public.game_rounds add column if not exists answered integer;
alter table public.game_rounds add column if not exists duration_ms integer;
create index if not exists game_answers_round_idx on public.game_answers (round_id);
create index if not exists game_rounds_student_idx on public.game_rounds (student_id, created_at desc);

-- 2. Points and progress for a pupil (tutor, or the pupil himself).
--    Lesson question right: points by the version's school year (Y3 3 ... Y6 6, Y7 8, Y8 10, Y9 12).
--    Game answer right: 3 points. Marked homework: the points already on students.points.
create or replace function public.pupil_progress(p_student uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  with allowed as (select 1 where p_student = (select auth.uid()) or private.is_tutor()),
  lesson as (
    select r.submitted_at as at, r.correct,
           coalesce(case split_part(r.question_key, '.', 2)
             when 'steps' then (q -> 'steps' ->> 'year')::int
             when 'challenge' then (q -> 'challenge' ->> 'year')::int
             else (q ->> 'year')::int end, 5) as yr
      from public.live_responses r
      join public.live_sessions s on s.id = r.session_id
      join public.assignments a on a.id = s.assignment_id
      cross join lateral (select e as q from jsonb_array_elements(a.questions) e where e ->> 'id' = split_part(r.question_key, '.', 1) limit 1) qq
      cross join allowed
     where s.student_id = p_student and s.undone_at is null and not s.practice and r.correct is not null
  ),
  game as (
    select g.created_at as at, g.correct from public.game_answers g, allowed where g.student_id = p_student
  ),
  pts as (
    select coalesce(sum(case when correct then case when yr <= 6 then greatest(yr, 3) when yr = 7 then 8 when yr = 8 then 10 else 12 end else 0 end), 0)::int as lessons from lesson
  ),
  days as (
    select d, sum(ln)::int as lesson_n, sum(lok)::int as lesson_ok, sum(gn)::int as game_n, sum(gok)::int as game_ok from (
      select (at at time zone 'Europe/London')::date d, 1 ln, case when correct then 1 else 0 end lok, 0 gn, 0 gok from lesson
      union all
      select (at at time zone 'Europe/London')::date, 0, 0, 1, case when correct then 1 else 0 end from game
    ) x group by d
  )
  select jsonb_build_object(
    'points', jsonb_build_object(
      'lessons', (select lessons from pts),
      'games', (select count(*) filter (where correct) * 3 from game)::int,
      'homework', coalesce((select st.points from public.students st, allowed where st.id = p_student), 0)),
    'days', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'lesson_n', lesson_n, 'lesson_ok', lesson_ok, 'game_n', game_n, 'game_ok', game_ok) order by d) from days), '[]'::jsonb)
  ) from allowed;
$$;
revoke execute on function public.pupil_progress(uuid) from public, anon;
grant execute on function public.pupil_progress(uuid) to authenticated;

-- 3. topic_stats: split lesson answers from homework ("work"), so Insights can say where each answer came from.
drop function if exists public.topic_stats(uuid);
create function public.topic_stats(p_student uuid)
returns table(topic_key text, subject text, answered integer, correct integer, game_answered integer, work_answered integer,
              avg_ms integer, recent_answered integer, recent_correct integer, last_at timestamptz, lesson_answered integer)
language sql stable security definer set search_path = '' as $$
  with allowed as (select 1 where p_student = (select auth.uid()) or private.is_tutor()),
  rows as (
    select g.topic_key, g.subject, g.correct, g.ms, 'game' as src, g.created_at as at
      from public.game_answers g, allowed where g.student_id = p_student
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
    select r.topic_key, '', r.correct, r.ms, 'lesson', r.submitted_at
      from public.live_responses r
      join public.live_sessions s on s.id = r.session_id
      cross join allowed
     where s.student_id = p_student and s.undone_at is null and r.correct is not null and r.topic_key is not null
  ),
  ranked as (select r.*, row_number() over (partition by r.topic_key order by r.at desc) as rn from rows r)
  select topic_key, max(subject), count(*)::integer, count(*) filter (where correct)::integer,
         count(*) filter (where src = 'game')::integer, count(*) filter (where src = 'work')::integer,
         avg(ms)::integer, count(*) filter (where rn <= 10)::integer, count(*) filter (where rn <= 10 and correct)::integer, max(at),
         count(*) filter (where src = 'lesson')::integer
    from ranked group by topic_key;
$$;
revoke execute on function public.topic_stats(uuid) from public, anon;
grant execute on function public.topic_stats(uuid) to authenticated;
