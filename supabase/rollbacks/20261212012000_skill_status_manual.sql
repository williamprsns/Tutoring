-- Rollback: keep the column's values in backup, then retire the column by renaming it (never dropped).
create table if not exists backup.skills_status_manual_rollback as select id, status, status_manual from public.skills;
alter table public.skills rename column status_manual to status_manual_retired;
