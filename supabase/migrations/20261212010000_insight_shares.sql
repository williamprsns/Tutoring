-- Insights tiles William sends to a pupil's dashboard ("My data"), like Games on his dashboard.
-- Additive: one new table. William writes; the pupil reads only his own rows.
create table if not exists public.insight_shares (
  student_id uuid not null references public.students(id) on delete cascade,
  tile text not null check (tile ~ '^[a-z][a-z0-9-]{1,40}$'),
  shared_at timestamptz not null default now(),
  primary key (student_id, tile)
);
alter table public.insight_shares enable row level security;
create policy insight_shares_select on public.insight_shares for select to authenticated
  using ((select private.is_tutor()) or student_id = (select auth.uid()));
create policy insight_shares_insert on public.insight_shares for insert to authenticated
  with check ((select private.is_tutor()));
create policy insight_shares_update on public.insight_shares for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy insight_shares_delete on public.insight_shares for delete to authenticated
  using ((select private.is_tutor()));
grant select, insert, update, delete on public.insight_shares to authenticated;
