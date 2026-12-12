-- Never drop: move the table to backup.
alter table public.student_sims set schema backup;
alter table backup.student_sims rename to student_sims_rolled_back;
