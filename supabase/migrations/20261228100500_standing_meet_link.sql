-- One Google Meet room per pupil, reused for every online lesson (Sunny asked for this, 28 Dec 2026).
alter table public.students add column if not exists meet_url text;

-- ZiChen keeps the room from Lesson 4.
update public.students s set meet_url = l.meet_url
from public.lessons l
where l.student_id = s.id and l.calendar_event_id = 'i5obe675jitbjudq1ulnqmhavo' and s.meet_url is null;

-- Any new online lesson without a link gets the pupil's usual one, however it was created.
create or replace function private.lesson_default_meet() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.meet_url is null and new.mode is distinct from 'in_person' then
    select s.meet_url into new.meet_url from public.students s where s.id = new.student_id;
  end if;
  return new;
end $$;
revoke all on function private.lesson_default_meet() from public;
drop trigger if exists lessons_default_meet on public.lessons;
create trigger lessons_default_meet before insert on public.lessons
  for each row execute function private.lesson_default_meet();
