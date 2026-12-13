-- Fix: the pupil's assignments policy looked up the lesson under his own RLS, where drafts are invisible,
-- so a draft's questions slipped through. Check the draft status with a security-definer helper instead.
create or replace function private.lesson_is_draft(p_lesson uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lessons l where l.id = p_lesson and l.status::text = 'draft')
$$;
revoke all on function private.lesson_is_draft(uuid) from public;
grant execute on function private.lesson_is_draft(uuid) to authenticated;

drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select using (
  (select private.is_tutor()) or (student_id = (select auth.uid()) and (lesson_id is null or not private.lesson_is_draft(lesson_id))));
