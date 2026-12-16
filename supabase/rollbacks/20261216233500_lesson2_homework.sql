-- Reverse of 20261216233500_lesson2_homework: move the new rows into backup instead of deleting them outright.
create table backup.homework_items_lesson2hw as select * from public.homework_items where lesson_id = '328be58a-e282-452d-955e-7caea812cb43';
create table backup.assignments_lesson2hw as select * from public.assignments where id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
delete from public.homework_items where lesson_id = '328be58a-e282-452d-955e-7caea812cb43';
delete from public.visual_links where assignment_id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
delete from public.assignment_keys where assignment_id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
delete from public.assignments where id = '5d2c0b7e-6a1f-4c3e-9b7a-2f8e1d4c6a10';
