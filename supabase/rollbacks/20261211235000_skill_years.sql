-- Rollback: keep the year labels, retire the column.
create table if not exists backup.skills_years_rollback as select id, years from public.skills;
alter table public.skills rename column years to years_retired;
