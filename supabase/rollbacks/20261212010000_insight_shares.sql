-- Rollback: keep the rows in backup, then retire the table by renaming it (never dropped).
create table if not exists backup.insight_shares_rollback as table public.insight_shares;
alter table public.insight_shares rename to insight_shares_retired;
