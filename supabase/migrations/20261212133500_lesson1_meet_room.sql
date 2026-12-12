-- Lesson 1: use the Meet room Sunny's calendar invite already has, so everyone lands in the same room.
create table backup.lessons_202612121335 as select * from public.lessons where id = '90fe8343-e6d3-41d8-9b57-e23a28c7eb72';
update public.lessons set meet_url = 'https://meet.google.com/whb-pxyi-juu' where id = '90fe8343-e6d3-41d8-9b57-e23a28c7eb72';
