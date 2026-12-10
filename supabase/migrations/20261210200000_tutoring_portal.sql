-- Tutoring portal: tutor + student (+ parent) accounts, lessons, skills, assignments, timed tests.
-- Accounts are created by the tutor only (no public sign-up). Students log in with a username;
-- the app maps it to a hidden email <username>@students.tutor.williamparsons.me.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists private;

-- ---------- Types ----------
create type public.user_role as enum ('tutor', 'student', 'parent');
create type public.skill_status as enum ('not_started', 'learning', 'secure', 'mastered');
create type public.assignment_kind as enum ('practice', 'timed_test', 'simulation', 'game', 'link', 'reading');
create type public.assignment_status as enum ('set', 'in_progress', 'done');
create type public.lesson_status as enum ('scheduled', 'done', 'cancelled');

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  username text unique,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key references public.profiles (id) on delete cascade,
  year_group text,
  school text,
  goal text,
  interests text[] not null default '{}',
  profile_notes text,
  parent_name text,
  parent_email text,
  notify_email text not null default 'studio@williamparsons.me',
  points integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  title text not null,
  focus text,
  plan text,
  homework text,
  meet_url text,
  location text,
  status public.lesson_status not null default 'scheduled',
  notified_at timestamptz,
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lessons_time_order check (ends_at > starts_at)
);

-- Private notes about each lesson: tutor only.
create table public.lesson_notes (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  subject text not null,
  strand text not null,
  title text not null,
  detail text,
  sort_order integer not null default 0,
  status public.skill_status not null default 'not_started',
  self_rating smallint check (self_rating between 1 and 3),
  lesson_id uuid references public.lessons (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Questions are stored WITHOUT answers; answers live in assignment_keys (tutor only).
-- questions: [{ id, prompt, type: 'choice'|'number'|'text', options?: string[], marks?: number, image?: string }]
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  kind public.assignment_kind not null,
  subject text,
  title text not null,
  instructions text,
  url text,
  time_limit_seconds integer check (time_limit_seconds is null or time_limit_seconds > 0),
  questions jsonb not null default '[]'::jsonb,
  source text,
  due_at timestamptz,
  status public.assignment_status not null default 'set',
  lesson_id uuid references public.lessons (id) on delete set null,
  points integer not null default 10,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- answers: { "<question id>": "<correct answer>" } ; for number questions a numeric string
create table public.assignment_keys (
  assignment_id uuid primary key references public.assignments (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  marked jsonb,
  score integer,
  max_score integer,
  seconds_taken integer
);

create table public.settings (
  key text primary key,
  value text not null
);
insert into public.settings (key, value) values
  ('tutor_email', 'studio@williamparsons.me'),
  ('from_email', 'William Parsons Tutoring <tutoring@williamparsons.me>'),
  ('site_url', 'https://tutoring.williamparsons.me');

-- ---------- Indexes ----------
create index lessons_student_starts_idx on public.lessons (student_id, starts_at);
create index lessons_reminder_idx on public.lessons (starts_at) where status = 'scheduled' and reminded_at is null;
create index skills_student_idx on public.skills (student_id, subject, sort_order);
create index skills_lesson_idx on public.skills (lesson_id);
create index assignments_student_idx on public.assignments (student_id, status);
create index assignments_lesson_idx on public.assignments (lesson_id);
create index attempts_assignment_idx on public.attempts (assignment_id);
create index attempts_student_idx on public.attempts (student_id);

-- ---------- Helpers ----------
create or replace function private.is_tutor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'tutor'
  );
$$;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger lessons_touch before update on public.lessons
  for each row execute function private.touch_updated_at();
create trigger skills_touch before update on public.skills
  for each row execute function private.touch_updated_at();

grant usage on schema private to authenticated;
grant execute on function private.is_tutor() to authenticated;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.lessons enable row level security;
alter table public.skills enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_keys enable row level security;
alter table public.attempts enable row level security;
alter table public.settings enable row level security;
alter table public.lesson_notes enable row level security;
create policy lesson_notes_all on public.lesson_notes for all to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_tutor()));
create policy profiles_insert on public.profiles for insert to authenticated
  with check ((select private.is_tutor()));
create policy profiles_update on public.profiles for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy profiles_delete on public.profiles for delete to authenticated
  using ((select private.is_tutor()));

-- students
create policy students_select on public.students for select to authenticated
  using (id = (select auth.uid()) or (select private.is_tutor()));
create policy students_insert on public.students for insert to authenticated
  with check ((select private.is_tutor()));
create policy students_update on public.students for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy students_delete on public.students for delete to authenticated
  using ((select private.is_tutor()));

-- lessons (students read their own; private notes live in lesson_notes)
create policy lessons_select on public.lessons for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_tutor()));
create policy lessons_insert on public.lessons for insert to authenticated
  with check ((select private.is_tutor()));
create policy lessons_update on public.lessons for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy lessons_delete on public.lessons for delete to authenticated
  using ((select private.is_tutor()));

-- skills (students may only set their own self_rating via RPC)
create policy skills_select on public.skills for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_tutor()));
create policy skills_insert on public.skills for insert to authenticated
  with check ((select private.is_tutor()));
create policy skills_update on public.skills for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy skills_delete on public.skills for delete to authenticated
  using ((select private.is_tutor()));

-- assignments
create policy assignments_select on public.assignments for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_tutor()));
create policy assignments_insert on public.assignments for insert to authenticated
  with check ((select private.is_tutor()));
create policy assignments_update on public.assignments for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy assignments_delete on public.assignments for delete to authenticated
  using ((select private.is_tutor()));

-- assignment_keys: tutor only
create policy keys_select on public.assignment_keys for select to authenticated
  using ((select private.is_tutor()));
create policy keys_insert on public.assignment_keys for insert to authenticated
  with check ((select private.is_tutor()));
create policy keys_update on public.assignment_keys for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy keys_delete on public.assignment_keys for delete to authenticated
  using ((select private.is_tutor()));

-- attempts: students read their own; writes happen through RPCs
create policy attempts_select on public.attempts for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_tutor()));
create policy attempts_insert on public.attempts for insert to authenticated
  with check ((select private.is_tutor()));
create policy attempts_update on public.attempts for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy attempts_delete on public.attempts for delete to authenticated
  using ((select private.is_tutor()));

-- settings: tutor only
create policy settings_select on public.settings for select to authenticated
  using ((select private.is_tutor()));
create policy settings_update on public.settings for update to authenticated
  using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy settings_insert on public.settings for insert to authenticated
  with check ((select private.is_tutor()));
create policy settings_delete on public.settings for delete to authenticated
  using ((select private.is_tutor()));

-- ---------- Student RPCs ----------

-- Start (or resume) an attempt. Returns the attempt id and its start time so the timer survives reloads.
create or replace function public.start_attempt(p_assignment uuid)
returns table (attempt_id uuid, started_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student uuid := (select auth.uid());
  v_attempt public.attempts;
begin
  if not exists (select 1 from public.assignments a where a.id = p_assignment and a.student_id = v_student) then
    raise exception 'Not your assignment';
  end if;

  select * into v_attempt from public.attempts t
   where t.assignment_id = p_assignment and t.student_id = v_student and t.finished_at is null
   order by t.started_at desc limit 1;

  if v_attempt.id is null then
    insert into public.attempts (assignment_id, student_id) values (p_assignment, v_student)
    returning * into v_attempt;
    update public.assignments set status = 'in_progress'
     where id = p_assignment and status = 'set';
  end if;

  return query select v_attempt.id, v_attempt.started_at;
end;
$$;

-- Submit answers; marks server-side against assignment_keys. Numbers compare numerically,
-- text compares case- and space-insensitively.
create or replace function public.submit_attempt(p_attempt uuid, p_answers jsonb)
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
      v_ok := null; -- not auto-marked (tutor marks)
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

-- Mark a non-test assignment (sim, game, link, reading) as done.
create or replace function public.complete_assignment(p_assignment uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student uuid := (select auth.uid());
  v_points integer;
begin
  update public.assignments
     set status = 'done', completed_at = now()
   where id = p_assignment and student_id = v_student and status <> 'done' and kind <> 'timed_test'
   returning points into v_points;
  if v_points is not null then
    update public.students set points = points + v_points where id = v_student;
  end if;
end;
$$;

-- Student says how confident they feel about a skill (1-3 stars). Tutor still owns the status.
create or replace function public.rate_skill(p_skill uuid, p_rating smallint)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.skills set self_rating = p_rating
   where id = p_skill and student_id = (select auth.uid()) and p_rating between 1 and 3;
$$;

revoke execute on function public.start_attempt(uuid) from public, anon;
revoke execute on function public.submit_attempt(uuid, jsonb) from public, anon;
revoke execute on function public.complete_assignment(uuid) from public, anon;
revoke execute on function public.rate_skill(uuid, smallint) from public, anon;
grant execute on function public.start_attempt(uuid) to authenticated;
grant execute on function public.submit_attempt(uuid, jsonb) to authenticated;
grant execute on function public.complete_assignment(uuid) to authenticated;
grant execute on function public.rate_skill(uuid, smallint) to authenticated;
