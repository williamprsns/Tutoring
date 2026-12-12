-- William, 12 Dec: "if there's no point having a visual, don't have it; if you do, make it a real diagram, not text
-- with arrows". Text-only cards (kinds 'flow' and 'note') stop being recommended anywhere. The visuals stay in the
-- library; the links are kept in backup.*_202612121155. Rollback file alongside.
create table if not exists backup.visual_links_202612121155 as table public.visual_links;
create table if not exists backup.bank_question_visuals_202612121155 as table public.bank_question_visuals;
delete from public.visual_links l using public.visuals v where v.id = l.visual_id and v.kind in ('flow', 'note');
delete from public.bank_question_visuals b using public.visuals v where v.id = b.visual_id and v.kind in ('flow', 'note');
