-- Book Lesson 3 for today at 3pm: renamed "Lesson 3"; the studio calendar invite went to Sunny with a Meet room
-- created by studio@williamparsons.me (the host). notified_at is set so the portal doesn't email her a second time.
update public.lessons set title = 'Lesson 3', status = 'scheduled', starts_at = '2026-12-19 15:00:00+00', ends_at = '2026-12-19 16:00:00+00',
  meet_url = 'https://meet.google.com/pnn-dicf-sqq', calendar_event_id = 'ljin2nd06tdtqndskdecr9pgao',
  calendar_url = 'https://www.google.com/calendar/event?eid=bGppbjJuZDA2dGR0cW5kc2tkZWNyOXBnYW8gc3R1ZGlvQHdpbGxpYW1wYXJzb25zLm1l',
  invited_at = '2026-12-19 12:57:57+00', invited_email = 'sunnywei810@gmail.com', notified_at = now(), updated_at = now()
 where id = '3b847de7-585d-4516-812e-7fce8fe10781';
