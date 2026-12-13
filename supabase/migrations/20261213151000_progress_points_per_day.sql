-- Progress over time shows points each day (harder questions earn more), split lessons / games.
do $do$
declare d text; n int := 0;
begin
  d := pg_get_functiondef('public.pupil_progress'::regproc);
  d := replace(d, 'sum(gok)::int as game_ok from (', 'sum(gok)::int as game_ok, sum(lp)::int as lesson_pts, sum(gp)::int as game_pts from (');
  d := replace(d, $q$case when correct then 1 else 0 end lok, 0 gn, 0 gok from lesson$q$,
    $q$case when correct then 1 else 0 end lok, 0 gn, 0 gok, case when correct then case when yr <= 6 then greatest(yr, 3) when yr = 7 then 8 when yr = 8 then 10 else 12 end else 0 end lp, 0 gp from lesson$q$);
  d := replace(d, $q$0, 0, 1, case when correct then 1 else 0 end from game$q$, $q$0, 0, 1, case when correct then 1 else 0 end, 0, case when correct then 3 else 0 end from game$q$);
  d := replace(d, $q$'game_ok', game_ok)$q$, $q$'game_ok', game_ok, 'lesson_pts', lesson_pts, 'game_pts', game_pts)$q$);
  if position('lesson_pts' in d) = 0 or position('gp from lesson' in d) = 0 or position('else 0 end from game' in d) = 0 then raise exception 'pupil_progress text did not match'; end if;
  execute d;
end $do$;
