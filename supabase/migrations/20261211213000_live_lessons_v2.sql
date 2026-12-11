-- Live lessons v2 (11 Dec 2026, from William's mock lesson). Additive only.
-- 1. Per-lesson marks, so practice-run red/amber/green stays inside the practice run.
-- 2. Presence: which page the pupil is on and whether his live screen is open (heartbeat), plus the state of
--    an interactive visual he's filling in (the factor tree).
-- 3. A history of every answer he sends, each with its own timestamp.
-- 4. Session extras: general lesson notes, the visual on his screen, a pushed game, pen-and-paper on/off.
-- 5. A visuals library, with recommended visuals linked to questions.
-- 6. Games William has sent to the pupil's dashboard.

alter table public.live_sessions
  add column general_notes text not null default '',
  add column visual jsonb,
  add column game text,
  add column pen boolean not null default false;

create table public.live_marks (
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  question_id text not null,
  rag text check (rag in ('red', 'amber', 'green')),
  updated_at timestamptz not null default now(),
  primary key (session_id, question_id)
);

create table public.live_presence (
  session_id uuid primary key references public.live_sessions (id) on delete cascade,
  page text not null default '',
  question_key text,
  tool jsonb,
  seen_at timestamptz not null default now()
);

create table public.live_answer_log (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  question_key text not null,
  answer text not null,
  correct boolean,
  ms integer,
  at timestamptz not null default now()
);
create index live_answer_log_session_idx on public.live_answer_log (session_id, at);

create table public.visuals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null,
  params jsonb not null default '{}'::jsonb,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.visual_links (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  question_id text not null,
  visual_id uuid not null references public.visuals (id) on delete cascade,
  sort_order integer not null default 0,
  primary key (assignment_id, question_id, visual_id)
);
create index visual_links_visual_idx on public.visual_links (visual_id);

create table public.student_games (
  student_id uuid not null references public.students (id) on delete cascade,
  game text not null,
  pushed_at timestamptz not null default now(),
  primary key (student_id, game)
);

alter table public.live_marks enable row level security;
alter table public.live_presence enable row level security;
alter table public.live_answer_log enable row level security;
alter table public.visuals enable row level security;
alter table public.visual_links enable row level security;
alter table public.student_games enable row level security;

-- Tutor-only tables.
create policy live_marks_all on public.live_marks for all to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy visuals_all on public.visuals for all to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy visual_links_all on public.visual_links for all to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));

-- Presence: the tutor reads and writes (practice runs); the pupil writes only through live_ping().
create policy live_presence_select on public.live_presence for select to authenticated using ((select private.is_tutor()));
create policy live_presence_insert on public.live_presence for insert to authenticated with check ((select private.is_tutor()));
create policy live_presence_update on public.live_presence for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy live_presence_delete on public.live_presence for delete to authenticated using ((select private.is_tutor()));

-- Answer history: the pupil can read his own; writes come from live_answer() (or the tutor in a practice run).
create policy live_answer_log_select on public.live_answer_log for select to authenticated
  using ((select private.is_tutor()) or exists (select 1 from public.live_sessions s where s.id = session_id and s.student_id = (select auth.uid())));
create policy live_answer_log_insert on public.live_answer_log for insert to authenticated with check ((select private.is_tutor()));
create policy live_answer_log_update on public.live_answer_log for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy live_answer_log_delete on public.live_answer_log for delete to authenticated using ((select private.is_tutor()));

-- Games on the pupil's dashboard: he reads his own list; only the tutor changes it.
create policy student_games_select on public.student_games for select to authenticated
  using ((select private.is_tutor()) or student_id = (select auth.uid()));
create policy student_games_insert on public.student_games for insert to authenticated with check ((select private.is_tutor()));
create policy student_games_update on public.student_games for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy student_games_delete on public.student_games for delete to authenticated using ((select private.is_tutor()));

-- The pupil's heartbeat: page he's on, question on his screen, and an interactive visual's state.
-- Finds his own running (non-practice) lesson itself, so the dashboard can call it too.
create or replace function public.live_ping(p_page text, p_key text default null, p_tool jsonb default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_id uuid;
begin
  select id into v_id from public.live_sessions
   where student_id = (select auth.uid()) and status = 'live' and not practice
   order by created_at desc limit 1;
  if v_id is null then return; end if;
  insert into public.live_presence as p (session_id, page, question_key, tool, seen_at)
  values (v_id, left(coalesce(p_page, ''), 200), left(p_key, 100), p_tool, now())
  on conflict (session_id) do update set page = excluded.page, question_key = excluded.question_key,
    tool = coalesce(excluded.tool, case when p.question_key is not distinct from excluded.question_key then p.tool end),
    seen_at = now();
end;
$$;
revoke execute on function public.live_ping(text, text, jsonb) from public, anon;
grant execute on function public.live_ping(text, text, jsonb) to authenticated;

-- live_answer now also keeps every final answer in the history.
create or replace function public.live_answer(p_session uuid, p_key text, p_answer text, p_final boolean, p_ms integer default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.live_sessions;
  v_q jsonb;
  v_base text := split_part(p_key, '.', 1);
  v_var text := nullif(split_part(p_key, '.', 2), '');
  v_type text;
  v_correct text;
  v_given text := trim(coalesce(p_answer, ''));
  v_ok boolean;
begin
  select * into v_s from public.live_sessions where id = p_session;
  if v_s.id is null or v_s.student_id <> (select auth.uid()) or v_s.status <> 'live' then
    raise exception 'not your live lesson';
  end if;
  if v_var is not null and v_var not in ('steps', 'challenge') then raise exception 'bad question key'; end if;
  select q into v_q from public.assignments a, jsonb_array_elements(a.questions) q where a.id = v_s.assignment_id and q ->> 'id' = v_base;
  if v_q is null then raise exception 'no such question'; end if;
  v_type := coalesce(case when v_var is null then v_q ->> 'type' else v_q -> v_var ->> 'type' end, 'text');

  if p_final then
    select k.answers ->> p_key into v_correct from public.assignment_keys k where k.assignment_id = v_s.assignment_id;
    if v_correct is null or v_given = '' then
      v_ok := null;
    elsif v_type = 'number' then
      begin
        v_ok := abs(replace(v_given, ',', '')::numeric - replace(v_correct, ',', '')::numeric) < 0.0001;
      exception when others then v_ok := false;
      end;
    else
      v_ok := lower(regexp_replace(v_given, '\s+', ' ', 'g')) = lower(regexp_replace(v_correct, '\s+', ' ', 'g'));
    end if;
    insert into public.live_answer_log (session_id, question_key, answer, correct, ms)
    values (p_session, p_key, left(v_given, 2000), v_ok, p_ms);
  end if;

  insert into public.live_responses as r (session_id, question_key, topic_key, draft, answer, correct, ms, submitted_at, updated_at)
  values (p_session, p_key, v_q ->> 'topic', left(v_given, 2000),
          case when p_final then left(v_given, 2000) end, case when p_final then v_ok end,
          case when p_final then p_ms end, case when p_final then now() end, now())
  on conflict (session_id, question_key) do update set
    draft = excluded.draft,
    answer = case when p_final then excluded.answer else r.answer end,
    correct = case when p_final then excluded.correct else r.correct end,
    ms = case when p_final then excluded.ms else r.ms end,
    submitted_at = case when p_final then excluded.submitted_at else r.submitted_at end,
    updated_at = now();
end;
$$;
revoke execute on function public.live_answer(uuid, text, text, boolean, integer) from public, anon;
grant execute on function public.live_answer(uuid, text, text, boolean, integer) to authenticated;

alter publication supabase_realtime add table public.live_presence, public.live_answer_log;
