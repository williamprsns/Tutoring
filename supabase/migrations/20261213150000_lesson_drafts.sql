-- Draft lessons: William plans a lesson (topics, questions, notes, practice runs) before booking it.
-- A draft sends no email, gets no reminder, and the pupil can't see it or its questions until it's booked.
alter type public.lesson_status add value if not exists 'draft';

drop policy if exists lessons_select on public.lessons;
create policy lessons_select on public.lessons for select using (
  (select private.is_tutor()) or (student_id = (select auth.uid()) and status::text <> 'draft'));

drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select using (
  (select private.is_tutor()) or (student_id = (select auth.uid()) and not exists (
    select 1 from public.lessons l where l.id = assignments.lesson_id and l.status::text = 'draft')));

drop policy if exists lesson_topics_select on public.lesson_topics;
create policy lesson_topics_select on public.lesson_topics for select using (
  (select private.is_tutor()) or exists (
    select 1 from public.lessons l where l.id = lesson_topics.lesson_id and l.student_id = (select auth.uid()) and l.status::text <> 'draft'));
