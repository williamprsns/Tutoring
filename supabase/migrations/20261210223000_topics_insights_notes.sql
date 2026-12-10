-- Topics, per-question performance data, the tutor's notes on each question, and live answers.

-- Topic tiles: each skill row is a topic tile for one pupil; topic_key links it to tagged questions.
alter table public.skills add column topic_key text;
create unique index skills_student_topic_key on public.skills (student_id, topic_key) where topic_key is not null;

-- Which topic tiles a lesson covers, in order.
create table public.lesson_topics (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  skill_id uuid not null references public.skills (id) on delete cascade,
  position integer not null default 0,
  primary key (lesson_id, skill_id)
);
create index lesson_topics_skill_idx on public.lesson_topics (skill_id);
alter table public.lesson_topics enable row level security;
create policy lesson_topics_select on public.lesson_topics for select to authenticated
  using ((select private.is_tutor()) or exists (select 1 from public.lessons l where l.id = lesson_id and l.student_id = (select auth.uid())));
create policy lesson_topics_insert on public.lesson_topics for insert to authenticated with check ((select private.is_tutor()));
create policy lesson_topics_update on public.lesson_topics for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy lesson_topics_delete on public.lesson_topics for delete to authenticated using ((select private.is_tutor()));

-- One row per game question answered: which topic, right or wrong, how long it took.
create table public.game_answers (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students (id) on delete cascade,
  game text not null,
  topic_key text not null,
  subject text not null,
  correct boolean not null,
  ms integer not null check (ms >= 0 and ms < 3600000),
  created_at timestamptz not null default now()
);
create index game_answers_student_topic_idx on public.game_answers (student_id, topic_key, created_at desc);
alter table public.game_answers enable row level security;
create policy game_answers_select on public.game_answers for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_tutor()));
create policy game_answers_insert on public.game_answers for insert to authenticated
  with check (student_id = (select auth.uid()) and exists (select 1 from public.students s where s.id = (select auth.uid())));
create policy game_answers_delete on public.game_answers for delete to authenticated using ((select private.is_tutor()));

-- The tutor's red/amber/green tick and note on each question of a piece of work.
create table public.question_notes (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  question_id text not null,
  rag text check (rag in ('red', 'amber', 'green')),
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (assignment_id, question_id)
);
alter table public.question_notes enable row level security;
create policy question_notes_select on public.question_notes for select to authenticated
  using ((select private.is_tutor()) or exists (select 1 from public.assignments a where a.id = assignment_id and a.student_id = (select auth.uid())));
create policy question_notes_insert on public.question_notes for insert to authenticated with check ((select private.is_tutor()));
create policy question_notes_update on public.question_notes for update to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy question_notes_delete on public.question_notes for delete to authenticated using ((select private.is_tutor()));

-- Time spent on each question (ms), and live saving of answers so the tutor can see them during a lesson.
alter table public.attempts add column timings jsonb not null default '{}'::jsonb;

create or replace function public.save_attempt_progress(p_attempt uuid, p_answers jsonb, p_timings jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.attempts set answers = coalesce(p_answers, '{}'::jsonb), timings = coalesce(p_timings, '{}'::jsonb)
   where id = p_attempt and student_id = (select auth.uid()) and finished_at is null;
$$;
revoke execute on function public.save_attempt_progress(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_attempt_progress(uuid, jsonb, jsonb) to authenticated;

-- submit_attempt now also stores per-question timings.
drop function public.submit_attempt(uuid, jsonb);
create or replace function public.submit_attempt(p_attempt uuid, p_answers jsonb, p_timings jsonb default '{}'::jsonb)
returns table (score integer, max_score integer, marked jsonb)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student uuid := (select auth.uid());
  v_attempt public.attempts;
  v_assignment public.assignments;
  v_key jsonb;
  v_q jsonb;
  v_qid text;
  v_marks integer;
  v_given text;
  v_correct text;
  v_ok boolean;
  v_score integer := 0;
  v_max integer := 0;
  v_marked jsonb := '{}'::jsonb;
begin
  select * into v_attempt from public.attempts where id = p_attempt and student_id = v_student;
  if v_attempt.id is null then raise exception 'Attempt not found'; end if;
  if v_attempt.finished_at is not null then raise exception 'Already submitted'; end if;

  select * into v_assignment from public.assignments where id = v_attempt.assignment_id;
  select coalesce(k.answers, '{}'::jsonb) into v_key from public.assignment_keys k where k.assignment_id = v_assignment.id;
  v_key := coalesce(v_key, '{}'::jsonb);

  for v_q in select * from jsonb_array_elements(v_assignment.questions) loop
    v_qid := v_q ->> 'id';
    v_marks := coalesce((v_q ->> 'marks')::integer, 1);
    v_max := v_max + v_marks;
    v_given := btrim(coalesce(p_answers ->> v_qid, ''));
    v_correct := btrim(coalesce(v_key ->> v_qid, ''));
    if v_correct = '' then
      v_ok := null;
    elsif (v_q ->> 'type') = 'number' then
      begin
        v_ok := abs(replace(v_given, ',', '')::numeric - replace(v_correct, ',', '')::numeric) < 0.0001;
      exception when others then
        v_ok := false;
      end;
    else
      v_ok := lower(regexp_replace(v_given, '\s+', ' ', 'g')) = lower(regexp_replace(v_correct, '\s+', ' ', 'g'));
    end if;
    if v_ok then v_score := v_score + v_marks; end if;
    v_marked := v_marked || jsonb_build_object(v_qid, jsonb_build_object('correct', v_ok, 'answer', v_correct));
  end loop;

  update public.attempts
     set finished_at = now(),
         answers = coalesce(p_answers, '{}'::jsonb),
         timings = coalesce(p_timings, '{}'::jsonb),
         marked = v_marked,
         score = v_score,
         max_score = v_max,
         seconds_taken = greatest(0, extract(epoch from (now() - v_attempt.started_at))::integer)
   where id = p_attempt;

  update public.assignments set status = 'done', completed_at = now() where id = v_assignment.id;
  update public.students set points = points + v_assignment.points + v_score where id = v_student;

  return query select v_score, v_max, v_marked;
end;
$$;
revoke execute on function public.submit_attempt(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.submit_attempt(uuid, jsonb, jsonb) to authenticated;

-- Performance per topic, from games and from marked questions in work. Tutor or the pupil only.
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
