update public.live_sessions s set general_notes = b.general_notes from backup.live_sessions_202612121750 b where s.id = b.id;
