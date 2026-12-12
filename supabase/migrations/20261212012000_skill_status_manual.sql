-- Topic tiles move between Not started / Learning / Secure / Mastered automatically from his answers,
-- unless William has set one by hand (status_manual = true). Additive: one column, default false.
-- Backup first: backup.skills_202612120115 (all 43 tiles were "not_started", so none needed marking manual).
alter table public.skills add column if not exists status_manual boolean not null default false;
comment on column public.skills.status_manual is 'true = William set the status by hand; false = the portal sets it from his answers (rule in TutorStudent.tsx autoStatus).';
