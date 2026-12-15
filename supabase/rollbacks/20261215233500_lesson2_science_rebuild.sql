update public.assignments a set questions = b.questions from backup.assignments_202612152335 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612152335 b where b.assignment_id = k.assignment_id;
delete from public.visual_links where question_id in ('q27','q28','q29','q30') and visual_id in (select id from public.visuals where title in ('Frog life cycle','Butterfly life cycle','From pollen to seed','Torch, puppet and shadow','Light through a periscope'));
delete from public.visuals where title in ('Frog life cycle','Butterfly life cycle','From pollen to seed','Torch, puppet and shadow','Light through a periscope');
