-- One row per finished game round, so best scores follow the pupil across devices
-- (they used to live only in the browser that played them).
create table public.game_rounds (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  game text not null,
  score integer not null check (score >= 0),
  right_count integer not null default 0 check (right_count >= 0),
  created_at timestamptz not null default now()
);
create index game_rounds_student_game_idx on public.game_rounds (student_id, game, score desc);

alter table public.game_rounds enable row level security;
create policy game_rounds_select on public.game_rounds for select to authenticated
  using ((select private.is_tutor()) or student_id = (select auth.uid()));
create policy game_rounds_insert on public.game_rounds for insert to authenticated
  with check (student_id = (select auth.uid()));
