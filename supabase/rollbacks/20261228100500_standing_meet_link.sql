drop trigger if exists lessons_default_meet on public.lessons;
drop function if exists private.lesson_default_meet();
alter table public.students drop column if exists meet_url;
