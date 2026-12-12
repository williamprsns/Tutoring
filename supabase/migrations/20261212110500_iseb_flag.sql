-- ISEB Common Pre-Test label on each version of a bank question (Core column, Steps/Challenge inside their JSON).
-- Rule (from the ISEB Pre-Tests Framework 2026-27: maths and English up to end of Year 5; VR/NVR multiple choice;
-- no science or interview): Maths versions at Y4-Y5, plus Y6 for fractions/decimals/percentages/ordering (the
-- adaptive test's harder multi-step items); Reasoning at Y4-Y6; English punctuation/grammar (not free writing).
-- Backup: backup.bank_questions_202612121105. Rollback: supabase/rollbacks/20261212110500_iseb_flag.sql
create table if not exists backup.bank_questions_202612121105 as table public.bank_questions;
alter table public.bank_questions add column if not exists iseb_core boolean not null default false;

create or replace function private.iseb_fits(subject text, topic text, yr int) returns boolean
language sql immutable set search_path = '' as $$
  select case
    when yr is null then false
    when subject = 'Maths' then yr between 4 and 5
      or (yr = 6 and topic in ('maths.fdp','maths.percentages','maths.ordering','maths.fractions-of','maths.equivalent'))
    when subject = 'Reasoning' then yr between 4 and 6
    when subject = 'English' then topic = 'english.writing' and yr between 4 and 6
    else false end
$$;

update public.bank_questions b set
  iseb_core = private.iseb_fits(b.subject, b.topic_key, b.year_core),
  steps = case when b.steps is null then null else b.steps || jsonb_build_object('iseb', private.iseb_fits(b.subject, b.topic_key, (b.steps->>'year')::int)) end,
  challenge = case when b.challenge is null then null else b.challenge || jsonb_build_object('iseb', private.iseb_fits(b.subject, b.topic_key, (b.challenge->>'year')::int)) end;
-- Free creative writing isn't in the Pre-Test (it's multiple choice): only the punctuation question keeps the label.
update public.bank_questions set iseb_core = false where id = 'Q0082';
