-- Lesson 2 follow-ups promised in William's notes: prime ladder visual on Q3 (60 as primes), pool-path visual on Q17,
-- and his general notes tidied (using a magnet, letter positions, the new games named).
create table if not exists backup.session_notes_202612161820 as select * from public.session_notes where session_id = 'f151d7ef-3f07-42db-beda-b331f1e3df6f';
with v as (insert into public.visuals (title, kind, params, note) values ('Prime ladder: 60', 'ladder', '{"n": 60}'::jsonb, 'Divide by the smallest prime each time.') returning id)
insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) select 'e3a37cca-b200-4c56-8298-a9638ea69caa', 'q5', id, 0 from v;
with v as (insert into public.visuals (title, kind, params, note) values ('Path round a pool', 'border', '{"L": 25, "W": 10, "p": 2}'::jsonb, 'The path is on both ends.') returning id)
insert into public.visual_links (assignment_id, question_id, visual_id, sort_order) select 'e3a37cca-b200-4c56-8298-a9638ea69caa', 'q20', id, 1 from v;
update public.session_notes set updated_at = now(), body =
  replace(replace(replace(replace(replace(body,
    'I will try to come up with better visuals for the prime factor trick. It may take a few sessions to master.',
    'There''s now a prime ladder to help with the prime factor trick: keep dividing by the smallest prime that goes in. It may take a few sessions to master.'),
    'For verbal reasoning, try to improve your efficiency in counting alphabet letters. I might create a game for this.',
    'For verbal reasoning, practise finding letter positions in the alphabet quickly. A trick: M is the 13th letter, so for letters after M, count back from Z = 26. Letter Leap is a game for this.'),
    'Will break some of the processes up into simpler steps and make games for you to learn.',
    'We''ll break the processes up into simpler steps, and Separation Station is a game to help you learn them.'),
    'filtration, evaporation, magnetising, and sieving',
    'filtering, evaporating, using a magnet and sieving'),
    'I''ll try to make a visualisation or game for it.',
    'There''s now a visual for it, showing the path on both ends.')
 where session_id = 'f151d7ef-3f07-42db-beda-b331f1e3df6f';
