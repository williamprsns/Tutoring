update public.session_notes n set body = b.body, shared = b.shared from backup.session_notes_202612131635 b where b.session_id = n.session_id;
