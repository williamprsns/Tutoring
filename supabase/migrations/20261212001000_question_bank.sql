-- Question bank, sources, profile options and per-pupil subjects (12 Dec 2026).
-- Questions are written once in the bank (with answers, so tutor-only) and picked into work.
-- Additive only. Backup first: backup.students_202612120010.

create sequence if not exists public.bank_question_seq start 1;

create table if not exists public.question_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.bank_questions (
  id text primary key default ('Q' || lpad(nextval('public.bank_question_seq')::text, 4, '0')),
  subject text not null default 'Maths',
  topic_key text,
  years smallint[] not null default '{}',
  type text not null default 'number' check (type in ('choice', 'number', 'text')),
  prompt text not null,
  options text[] not null default '{}',
  answer text not null default '',
  hints text[] not null default '{}',
  pic text,
  pen boolean not null default false,
  steps jsonb,                       -- easier version {prompt,type,options,hints,pic,pen,answer}
  challenge jsonb,                   -- harder version, same shape
  source_id uuid references public.question_sources (id) on delete set null,
  organic boolean not null default true,   -- made up by William, no outside source
  games text[] not null default '{}',
  origin text,                        -- where it was first used, e.g. "The big check-up q12"
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bank_questions_topic_idx on public.bank_questions (topic_key);

create table if not exists public.bank_question_visuals (
  question_id text not null references public.bank_questions (id) on delete cascade,
  visual_id uuid not null references public.visuals (id) on delete cascade,
  sort_order integer not null default 0,
  primary key (question_id, visual_id)
);

-- Options William picks from in pupil profiles (interests, schools, goals); add-new writes here.
create table if not exists public.profile_options (
  kind text not null check (kind in ('interest', 'school', 'goal')),
  value text not null,
  primary key (kind, value)
);

alter table public.students
  add column if not exists subjects text[] not null default '{}',
  add column if not exists goals text[] not null default '{}';

-- Tutor only: these hold answers or are William's own lists.
alter table public.question_sources enable row level security;
alter table public.bank_questions enable row level security;
alter table public.bank_question_visuals enable row level security;
alter table public.profile_options enable row level security;
create policy question_sources_tutor on public.question_sources for all to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy bank_questions_tutor on public.bank_questions for all to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy bank_question_visuals_tutor on public.bank_question_visuals for all to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy profile_options_tutor on public.profile_options for all to authenticated using ((select private.is_tutor())) with check ((select private.is_tutor()));
grant usage, select on sequence public.bank_question_seq to authenticated;

create trigger bank_questions_touch before update on public.bank_questions for each row execute function private.touch_updated_at();

-- Sources he already uses (the resources pages on tutor.williamparsons.me).
insert into public.question_sources (name) values
  ('BOFA 11+'), ('ISEB Pre-Tests Prep Pack'), ('Bond Online Premium Plus'), ('KS2 SATs maths papers'),
  ('Primary Mathematics Challenge'), ('Corbettmaths Primary 5-a-day'), ('UKMT challenge papers'),
  ('CE 13+ past papers'), ('Common Entrance 13+ Revision Guides')
on conflict (name) do nothing;

insert into public.profile_options (kind, value) values
  ('interest', 'swimming'), ('interest', 'hockey'), ('interest', 'cricket'), ('interest', 'piano'),
  ('interest', 'clarinet'), ('interest', 'maths'), ('interest', 'DT'), ('interest', 'science'),
  ('school', 'Holmewood House'),
  ('goal', 'Eton'), ('goal', 'ISEB Pre-Tests (Nov 2027)'), ('goal', 'Eton interview'), ('goal', 'Common Entrance 13+')
on conflict do nothing;

update public.students set subjects = '{Maths,Science,Reasoning,Interview}', goals = '{Eton,"ISEB Pre-Tests (Nov 2027)","Eton interview"}'
 where id = '866c1e68-aa63-4c45-abff-99944dc36226' and subjects = '{}';
