update public.lessons l set title = b.title, starts_at = b.starts_at, ends_at = b.ends_at, status = b.status, meet_url = b.meet_url, calendar_event_id = b.calendar_event_id, calendar_url = b.calendar_url, invited_at = b.invited_at, invited_email = b.invited_email
  from backup.lessons_202612161008 b where b.id = l.id;
update public.assignments set title = 'Lesson 2: Primes, shapes and reasoning' where id = 'e3a37cca-b200-4c56-8298-a9638ea69caa';
