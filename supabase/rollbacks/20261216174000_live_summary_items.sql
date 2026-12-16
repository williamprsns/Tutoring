-- Moves the table aside rather than deleting it.
alter table if exists public.live_summary_items set schema backup;
