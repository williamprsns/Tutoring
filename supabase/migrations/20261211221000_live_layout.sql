-- William can reorder what ZiChen sees on his live lesson screen from the console.
-- layout is the order of the sections below the question header; null means the default order.
-- Backup taken first: backup.live_sessions_202612112210.
alter table public.live_sessions add column if not exists layout text[];
comment on column public.live_sessions.layout is 'Order of pupil screen sections (question, hints, answer, visual, game, note); null = default. Tutor-only write (existing RLS).';
