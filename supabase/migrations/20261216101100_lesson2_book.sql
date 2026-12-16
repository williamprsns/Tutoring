-- Book Lesson 2: the studio calendar invite went to Sunny with a new Meet room created by studio@williamparsons.me (the host).
update public.lessons set status = 'scheduled', meet_url = 'https://meet.google.com/fta-nhrd-bkg',
  calendar_event_id = 'g0ftviltr70st759tovajhbop0',
  calendar_url = 'https://www.google.com/calendar/event?eid=ZzBmdHZpbHRyNzBzdDc1OXRvdmFqaGJvcDAgc3R1ZGlvQHdpbGxpYW1wYXJzb25zLm1l',
  invited_at = '2026-12-16 10:10:09+00', invited_email = 'sunnywei810@gmail.com', updated_at = now()
 where id = '328be58a-e282-452d-955e-7caea812cb43';
