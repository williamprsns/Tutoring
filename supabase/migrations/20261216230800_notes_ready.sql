-- "Notes are ready" email: the parent's nickname for emails ("Dear Sunny"), and when the notes email went out.
create table if not exists backup.students_202612162308 as select * from public.students;
alter table public.students add column if not exists parent_nickname text;
alter table public.live_sessions add column if not exists notes_emailed_at timestamptz;
update public.students set parent_nickname = 'Sunny' where id = '866c1e68-aa63-4c45-abff-99944dc36226';
