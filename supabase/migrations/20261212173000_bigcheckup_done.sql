-- Lesson 1's Big check-up was worked through live, so it leaves his To do. No points added: they come from his answers.
create table backup.assignments_202612121730 as table public.assignments;
update public.assignments set status = 'done', completed_at = '2026-12-12T16:36:18+00:00'
 where id = '256f6191-5c10-4190-81e4-acbd56be9439' and status <> 'done';
