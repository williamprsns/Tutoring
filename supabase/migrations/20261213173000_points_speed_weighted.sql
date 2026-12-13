-- Points weigh speed as well as difficulty, to one decimal place.
--   points = year value × speed bonus × try factor
--   year value: Y3-6 = the year (at least 3), Y7 = 8, Y8 = 10, harder = 12
--   speed bonus: from ×1.5 (instant) down to ×1 at the expected time or slower (never below ×1);
--                expected time is 20 s for multiple choice, 40 s for a number, 60 s for anything written or built
--   try factor: ×1 right first time, ×0.5 right after a wrong answer
-- Games stay at 3 a right answer; homework at its marks.
create or replace function public.pupil_progress(p_student uuid) returns jsonb
language sql stable security definer set search_path = '' as $function$
  with allowed as (select 1 where p_student = (select auth.uid()) or private.is_tutor()),
  base as (
    select r.session_id, r.question_key, r.submitted_at as at, r.correct, r.ms,
           case split_part(r.question_key, '.', 2) when 'steps' then q -> 'steps' when 'challenge' then q -> 'challenge' else q end as v
      from public.live_responses r
      join public.live_sessions s on s.id = r.session_id
      join public.assignments a on a.id = s.assignment_id
      cross join lateral (select e as q from jsonb_array_elements(a.questions) e where e ->> 'id' = split_part(r.question_key, '.', 1) limit 1) qq
      cross join allowed
     where s.student_id = p_student and s.undone_at is null and not s.practice and r.correct is not null
  ),
  lesson as (
    select b.at, b.correct,
           case when not b.correct then 0::numeric else round((
             (case when coalesce((b.v ->> 'year')::int, 5) <= 6 then greatest(coalesce((b.v ->> 'year')::int, 5), 3)
                   when (b.v ->> 'year')::int = 7 then 8 when (b.v ->> 'year')::int = 8 then 10 else 12 end)
             * (1 + 0.5 * greatest(0, least(1, (e.expected - coalesce(b.ms, e.expected))::numeric / e.expected)))
             * (case when exists (select 1 from public.live_answer_log l where l.session_id = b.session_id and l.question_key = b.question_key and l.correct is false
                                   and l.at < coalesce((select min(l2.at) from public.live_answer_log l2 where l2.session_id = b.session_id and l2.question_key = b.question_key and l2.correct), 'infinity'))
                     then 0.5 else 1 end))::numeric, 1) end as pts
      from base b
      cross join lateral (select case when b.v ->> 'widget' is not null then 60000 when b.v ->> 'type' = 'choice' then 20000 when b.v ->> 'type' = 'number' then 40000 else 60000 end as expected) e
  ),
  game as (
    select g.created_at as at, g.correct from public.game_answers g, allowed where g.student_id = p_student
  ),
  days as (
    select d, sum(ln)::int as lesson_n, sum(lok)::int as lesson_ok, sum(gn)::int as game_n, sum(gok)::int as game_ok, round(sum(lp), 1) as lesson_pts, sum(gp)::int as game_pts from (
      select (at at time zone 'Europe/London')::date d, 1 ln, case when correct then 1 else 0 end lok, 0 gn, 0 gok, pts lp, 0 gp from lesson
      union all
      select (at at time zone 'Europe/London')::date, 0, 0, 1, case when correct then 1 else 0 end, 0, case when correct then 3 else 0 end from game
    ) x group by d
  )
  select jsonb_build_object(
    'points', jsonb_build_object(
      'lessons', (select coalesce(round(sum(pts), 1), 0) from lesson),
      'games', (select count(*) filter (where correct) * 3 from game)::int,
      'homework', coalesce((select st.points from public.students st, allowed where st.id = p_student), 0)),
    'days', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'lesson_n', lesson_n, 'lesson_ok', lesson_ok, 'game_n', game_n, 'game_ok', game_ok, 'lesson_pts', lesson_pts, 'game_pts', game_pts) order by d) from days), '[]'::jsonb)
  ) from allowed;
$function$;
