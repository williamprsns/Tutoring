-- Homework packs: for each lesson William sets a mix of question packs, games and simulations.
-- A question pack is an ordinary assignment marked homework (so it doesn't also show in To do); a game counts as done
-- once he finishes a round after it was set; a simulation he marks done himself.
alter table public.assignments add column if not exists homework boolean not null default false;

create table if not exists public.homework_items (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  kind text not null check (kind in ('questions', 'game', 'sim')),
  ref text not null,
  title text not null,
  position int not null default 0,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists homework_items_lesson on public.homework_items (lesson_id, position);
create index if not exists homework_items_student on public.homework_items (student_id);
alter table public.homework_items enable row level security;
create policy homework_items_tutor on public.homework_items for all using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy homework_items_pupil on public.homework_items for select using (
  student_id = (select auth.uid()) and not private.lesson_is_draft(lesson_id));

-- He ticks off a simulation himself (games and question packs tick themselves).
create or replace function public.homework_done(p_item uuid, p_done boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.homework_items set done_at = case when p_done then now() end
   where id = p_item and kind = 'sim' and (student_id = (select auth.uid()) or (select private.is_tutor()));
  if not found then raise exception 'not your homework'; end if;
end $$;
revoke all on function public.homework_done(uuid, boolean) from public, anon;
grant execute on function public.homework_done(uuid, boolean) to authenticated;
