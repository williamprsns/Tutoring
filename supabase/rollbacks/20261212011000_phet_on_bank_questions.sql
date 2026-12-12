-- Rollback: put the link table back as it was before tonight (full copy in backup.bank_question_visuals_202612120105).
-- The rows added tonight are first copied to backup, then removed from the live table; the triangle visual is renamed, not deleted.
create table if not exists backup.bank_question_visuals_added_20261212 as
  select b.* from public.bank_question_visuals b
  where not exists (select 1 from backup.bank_question_visuals_202612120105 o where o.question_id = b.question_id and o.visual_id = b.visual_id);
delete from public.bank_question_visuals b using backup.bank_question_visuals_added_20261212 a where a.question_id = b.question_id and a.visual_id = b.visual_id;
update public.visuals set kind = 'triangle_retired' where kind = 'triangle' and title = 'Angles in a triangle';
