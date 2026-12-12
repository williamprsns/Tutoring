-- PhET simulations William sends to a pupil's dashboard, the same way as student_games.
create table public.student_sims (
  student_id uuid not null references public.students(id) on delete cascade,
  sim text not null,
  pushed_at timestamptz not null default now(),
  primary key (student_id, sim)
);
alter table public.student_sims enable row level security;
create policy student_sims_select on public.student_sims for select to authenticated
  using ((select private.is_tutor()) or student_id = (select auth.uid()));
create policy student_sims_insert on public.student_sims for insert to authenticated
  with check ((select private.is_tutor()));
create policy student_sims_update on public.student_sims for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy student_sims_delete on public.student_sims for delete to authenticated
  using ((select private.is_tutor()));
revoke all on public.student_sims from anon;
grant select, insert, update, delete on public.student_sims to authenticated;
