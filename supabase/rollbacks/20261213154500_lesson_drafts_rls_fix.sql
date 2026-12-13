-- Back to the policy from 20261213150000_lesson_drafts.sql (which leaks drafts' questions; prefer fixing forward).
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select using (
  (select private.is_tutor()) or (student_id = (select auth.uid()) and not exists (
    select 1 from public.lessons l where l.id = assignments.lesson_id and l.status::text = 'draft')));
