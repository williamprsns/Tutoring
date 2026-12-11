-- Rollback for 20261212001000_question_bank.sql: move the new tables to backup (nothing dropped), retire the new columns.
alter table public.bank_question_visuals set schema backup;
alter table public.bank_questions set schema backup;
alter table public.question_sources set schema backup;
alter table public.profile_options set schema backup;
alter table public.students rename column subjects to subjects_retired;
alter table public.students rename column goals to goals_retired;
