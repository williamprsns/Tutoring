update public.visuals v set kind = b.kind, title = b.title, params = b.params from backup.visuals_202612121145 b where v.id = b.id;
delete from public.visual_links where assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439';
insert into public.visual_links select * from backup.visual_links_202612121145 where assignment_id = '256f6191-5c10-4190-81e4-acbd56be9439';
insert into public.bank_question_visuals select * from backup.bank_question_visuals_202612121145 on conflict do nothing;
delete from public.bank_question_visuals where question_id = 'Q0025' and visual_id = '4179eeb6-6db0-5754-a5ec-6772b45cbc27'
  and not exists (select 1 from backup.bank_question_visuals_202612121145 where question_id = 'Q0025' and visual_id = '4179eeb6-6db0-5754-a5ec-6772b45cbc27');
