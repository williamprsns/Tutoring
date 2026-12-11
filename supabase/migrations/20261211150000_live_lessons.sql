-- Live lesson mode (11 Dec 2026): William and the pupil go through a question set together.
-- William controls which question and which version (core / steps / challenge) is on screen, reveals hints,
-- and writes notes he can share; the pupil's typing and answers reach William as they happen.
-- Additive only: three new tables, two functions, topic_stats now also counts live answers.

create table public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  question_id text not null,
  variant text not null default 'core' check (variant in ('core', 'steps', 'challenge')),
  hints_shown integer not null default 0 check (hints_shown >= 0),
  question_started_at timestamptz not null default now(),
  timer_visible boolean not null default true,
  status text not null default 'live' check (status in ('live', 'ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ended_at timestamptz
);
create index live_sessions_student_idx on public.live_sessions (student_id, status, created_at desc);
create index live_sessions_assignment_idx on public.live_sessions (assignment_id);
create index live_sessions_lesson_idx on public.live_sessions (lesson_id);

-- One row per question version answered (question_key is 'q5', 'q5.steps' or 'q5.challenge').
create table public.live_responses (
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  question_key text not null,
  topic_key text,
  draft text not null default '',
  answer text,
  correct boolean,
  ms integer,
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (session_id, question_key)
);

-- William's note on a question version. The pupil sees it only once shared.
create table public.live_notes (
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  question_key text not null,
  body text not null default '',
  shared boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (session_id, question_key)
);

alter table public.live_sessions enable row level security;
alter table public.live_responses enable row level security;
alter table public.live_notes enable row level security;

-- live_sessions: tutor runs them; the pupil can only read his own.
create policy live_sessions_select on public.live_sessions for select to authenticated
  using ((select private.is_tutor()) or student_id = (select auth.uid()));
create policy live_sessions_insert on public.live_sessions for insert to authenticated with check ((select private.is_tutor()));
create policy live_sessions_update on public.live_sessions for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy live_sessions_delete on public.live_sessions for delete to authenticated using ((select private.is_tutor()));

-- live_responses: the pupil writes only through live_answer(); both can read his rows.
create policy live_responses_select on public.live_responses for select to authenticated
  using ((select private.is_tutor()) or exists (select 1 from public.live_sessions s where s.id = session_id and s.student_id = (select auth.uid())));
create policy live_responses_insert on public.live_responses for insert to authenticated with check ((select private.is_tutor()));
create policy live_responses_update on public.live_responses for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy live_responses_delete on public.live_responses for delete to authenticated using ((select private.is_tutor()));

-- live_notes: tutor writes; the pupil reads shared notes on his own sessions.
create policy live_notes_select on public.live_notes for select to authenticated
  using ((select private.is_tutor()) or (shared and exists (select 1 from public.live_sessions s where s.id = session_id and s.student_id = (select auth.uid()))));
create policy live_notes_insert on public.live_notes for insert to authenticated with check ((select private.is_tutor()));
create policy live_notes_update on public.live_notes for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy live_notes_delete on public.live_notes for delete to authenticated using ((select private.is_tutor()));

create trigger live_sessions_touch before update on public.live_sessions for each row execute function private.touch_updated_at();

-- The pupil's typing (p_final false) and answers (p_final true). Marks on the server against the answer key.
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

-- topic_stats now also counts marked answers from live lessons (as work).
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
     where s.student_id = p_student and r.correct is not null and r.topic_key is not null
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

-- Changes reach both screens straight away.
alter publication supabase_realtime add table public.live_sessions, public.live_responses, public.live_notes;
