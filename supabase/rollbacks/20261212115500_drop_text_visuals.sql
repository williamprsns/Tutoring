insert into public.visual_links select * from backup.visual_links_202612121155 on conflict do nothing;
insert into public.bank_question_visuals select * from backup.bank_question_visuals_202612121155 on conflict do nothing;
