-- Lesson summary curation: William can take a question off a lesson's summary (state 'hidden', with a Put back),
-- or add one he didn't reach for ZiChen to look over and redo (state 'added'). Nothing is ever deleted:
-- answers stay in live_responses / live_answer_log; this table only says what each summary shows.
create table if not exists public.live_summary_items (
  session_id uuid not null references public.live_sessions(id) on delete cascade,
  question_id text not null,
  state text not null check (state in ('hidden', 'added', 'none')),
  updated_at timestamptz not null default now(),
  primary key (session_id, question_id)
);
alter table public.live_summary_items enable row level security;
create policy live_summary_items_tutor on public.live_summary_items for all to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy live_summary_items_pupil_read on public.live_summary_items for select to authenticated
  using (exists (select 1 from public.live_sessions s where s.id = session_id and s.student_id = (select auth.uid())));
