-- Book or cancel any drafts first (update lessons set status = 'scheduled' where status = 'draft'); the enum value itself stays.
drop policy if exists lessons_select on public.lessons;
create policy lessons_select on public.lessons for select using ((student_id = (select auth.uid())) or (select private.is_tutor()));
drop policy if exists assignments_select on public.assignments;
create policy assignments_select on public.assignments for select using ((student_id = (select auth.uid())) or (select private.is_tutor()));
drop policy if exists lesson_topics_select on public.lesson_topics;
create policy lesson_topics_select on public.lesson_topics for select using ((select private.is_tutor()) or exists (select 1 from public.lessons l where l.id = lesson_topics.lesson_id and l.student_id = (select auth.uid())));
