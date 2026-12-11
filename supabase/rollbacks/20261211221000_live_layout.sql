-- Rollback for 20261211221000_live_layout.sql. Keeps the data: moves the column's values into backup first.
create table if not exists backup.live_sessions_layout_rollback as select id, layout from public.live_sessions;
alter table public.live_sessions rename column layout to layout_retired;
