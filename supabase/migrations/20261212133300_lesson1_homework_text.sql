-- Lesson 1: no arcade homework in the invite; William will set it in the lesson.
create table backup.lessons_202612121333 as select * from public.lessons where id = '90fe8343-e6d3-41d8-9b57-e23a28c7eb72';
update public.lessons set homework = 'We''ll decide this together in the lesson.' where id = '90fe8343-e6d3-41d8-9b57-e23a28c7eb72';
