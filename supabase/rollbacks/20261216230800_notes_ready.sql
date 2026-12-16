-- Columns are left in place (never delete); clear the values instead.
update public.students set parent_nickname = null;
update public.live_sessions set notes_emailed_at = null;
