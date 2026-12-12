update public.lessons l set meet_url = b.meet_url from backup.lessons_202612121335 b where l.id = b.id;
