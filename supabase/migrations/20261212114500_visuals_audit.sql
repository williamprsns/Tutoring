-- Visuals audit (William, 12 Dec): every visual reads the numbers of the version on screen, so copies of one visual
-- with other numbers are no longer needed. Step boxes with fixed numbers become real visual types (ratio table, mean,
-- sequence). Duplicate links, and pictures that repeat the question's own picture, come off Lesson 1 and the bank.
-- Removed links are moved to backup tables, not lost. Rollback: supabase/rollbacks/20261212114500_visuals_audit.sql
create table if not exists backup.visuals_202612121145 as table public.visuals;
create table if not exists backup.visual_links_202612121145 as table public.visual_links;
create table if not exists backup.bank_question_visuals_202612121145 as table public.bank_question_visuals;

update public.visuals set kind = 'sequence', title = 'Sequence and its gaps', params = '{"terms": [2, 3, 5, 8, 13]}' where id = 'a2dac419-a2fc-5a51-87ee-e9f8083037fc';
update public.visuals set kind = 'sequence', title = 'Sequence and its gaps (growing)', params = '{"terms": [2, 5, 11, 23]}' where id = '416df89c-ad18-5b9a-b652-b678c81cc2c3';
update public.visuals set kind = 'scale', title = 'Ratio table: scaling a recipe', params = '{"known": [4, 300], "ask": 6, "left": "people", "right": "g"}' where id = '40c01f4b-ba97-5447-9615-d6331d22e607';
update public.visuals set kind = 'mean', title = 'Total, then share', params = '{"numbers": [42, 38, 40, 44], "unit": "s", "mode": "mean"}' where id = '4755115d-6b9b-5922-b347-6478195681ec';
update public.visuals set kind = 'scale', title = 'Ratio table: distance and time', params = '{"known": [25, 50], "ask": 1, "left": "s", "right": "m"}' where id = '2f876559-ea87-5987-a8fb-e93340777b77';
update public.visuals set kind = 'scale', title = 'Ratio table: weight from mass', params = '{"known": [1, 10], "ask": 4, "left": "kg", "right": "N"}' where id = '2c6663a7-8a73-5384-9137-cd4d0bd41631';
update public.visuals set params = '{"items": ["first", "…", "…", "last"], "caption": "Put each name in order, one clue at a time."}' where id = '81852c19-636c-5de6-a915-fa1cca373a84';
update public.visuals set params = '{"lines": ["1 ↔ ?", "2 ↔ ?", "3 ↔ ?", "Each opposite pair adds to 7."]}' where id = 'f92a88c7-6a13-5e1b-a57e-5529dd1a36ee';
update public.visuals set title = 'Bar model: a fraction of an amount' where id = 'aaf9431b-d1b5-5f82-8306-12f21dae5b99';
update public.visuals set title = 'Bar model: fraction or percentage off' where id = '1af7a28a-e634-5f0f-b979-868e1cbf0e32';
update public.visuals set title = 'Make 9s, last digit makes 10' where id = '53ef7918-c73c-5f2d-ae41-ae6cb704660c';

create temp table drop_links(q int, visual uuid) on commit drop;
insert into drop_links values
(2, '06c37237-300c-5636-b433-48d236d0732b'),  -- same Make 9s visual, other numbers
(4, '42852de6-8630-5a66-8e28-f1f208e0255a'),  -- same place-value grid, other numbers
(6, 'b9db3a27-89da-54a8-adb9-cc8998b10584'),  -- same bar model, other numbers
(6, '317bb0c2-9cf9-533f-900b-4665d90c9b73'),  -- function machine repeats the bar model's idea
(7, '551c1095-c114-543f-8017-b3b74b9c24e2'),  -- factor tree repeats the Venn diagram's job here
(9, 'b837710a-3406-5a4e-9d61-fb5d1bd1e02b'),  -- hundred square repeats the bar model here
(25, 'fd92b112-d4f7-5edc-86bc-0699d29380c8'), -- no version of Q25 has numbered forces any more
(46, 'caac97e1-9c37-5c4e-bc78-8837cc55f3ed'), -- repeats the question's own picture
(47, 'c0ab80cc-13e6-5876-905c-2b223ce8d509'),
(49, '91ac879b-099d-540d-8daa-183a3d85c32f'),
(50, '360d7142-5130-5b47-98a2-25f0214743e8'),
(51, 'c559f56c-7ddd-5227-ae3d-c3bd2dea9bd5'),
(53, '6eed0f4c-4ae1-54c8-942b-eb6d507d3ecd');

delete from public.visual_links l using drop_links d
where l.assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439' and l.question_id = 'q' || d.q and l.visual_id = d.visual;
delete from public.bank_question_visuals b using drop_links d
where b.question_id = 'Q' || lpad(d.q::text, 4, '0') and b.visual_id = d.visual;

-- Q25's parachute Challenge: forces up and down
insert into public.visual_links (assignment_id, question_id, visual_id, sort_order)
select '256f6191-5c10-4190-81e4-acbd56be9439', 'q25', '4179eeb6-6db0-5754-a5ec-6772b45cbc27', 0
where not exists (select 1 from public.visual_links where assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439' and question_id = 'q25' and visual_id = '4179eeb6-6db0-5754-a5ec-6772b45cbc27');
insert into public.bank_question_visuals (question_id, visual_id, sort_order) values ('Q0025', '4179eeb6-6db0-5754-a5ec-6772b45cbc27', 0) on conflict do nothing;

-- PhET simulations linked to a bank question become recommended visuals for the same question in Lesson 1.
insert into public.visual_links (assignment_id, question_id, visual_id, sort_order)
select '256f6191-5c10-4190-81e4-acbd56be9439', 'q' || ltrim(substr(b.question_id, 2), '0'), b.visual_id, 10 + b.sort_order
from public.bank_question_visuals b join public.visuals v on v.id = b.visual_id
where v.kind = 'phet' and b.question_id between 'Q0001' and 'Q0053'
on conflict do nothing;
