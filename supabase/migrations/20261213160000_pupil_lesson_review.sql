-- Past lessons for the pupil: a page per lesson with William's shared general notes, every question as a tile,
-- View (his answers, times, the right answer, the visual) and Redo (checked on the server, the key never leaves it).
-- 1. General notes move to their own table with a Share switch, because live_sessions is readable by the pupil.
create table if not exists backup.live_sessions_202612131600 as table public.live_sessions;

create table if not exists public.session_notes (
  session_id uuid primary key references public.live_sessions (id) on delete cascade,
  body text not null default '',
  shared boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.session_notes enable row level security;
create policy session_notes_tutor on public.session_notes for all using ((select private.is_tutor())) with check ((select private.is_tutor()));
create policy session_notes_pupil on public.session_notes for select using (
  shared and exists (select 1 from public.live_sessions s where s.id = session_notes.session_id and s.student_id = (select auth.uid())));

insert into public.session_notes (session_id, body)
  select id, general_notes from public.live_sessions where coalesce(general_notes, '') <> ''
  on conflict (session_id) do nothing;
update public.live_sessions set general_notes = '' where coalesce(general_notes, '') <> '';

-- 2. Visuals: the pupil can see the visuals linked to his own (booked) work.
create or replace function private.visual_is_mine(p_visual uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.visual_links v join public.assignments a on a.id = v.assignment_id
                  where v.visual_id = p_visual and a.student_id = (select auth.uid())
                    and (a.lesson_id is null or not private.lesson_is_draft(a.lesson_id)))
$$;
revoke all on function private.visual_is_mine(uuid) from public;
grant execute on function private.visual_is_mine(uuid) to authenticated;
create policy visual_links_pupil on public.visual_links for select using (
  exists (select 1 from public.assignments a where a.id = visual_links.assignment_id and a.student_id = (select auth.uid())));
create policy visuals_pupil on public.visuals for select using (private.visual_is_mine(id));

-- 3. Redo: mark an answer without giving the key away.
create or replace function public.check_answer(p_assignment uuid, p_key text, p_answer text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_a public.assignments; v_q jsonb; v_type text; v_correct text;
  v_base text := split_part(p_key, '.', 1); v_var text := nullif(split_part(p_key, '.', 2), '');
  v_given text := trim(coalesce(p_answer, ''));
begin
  select * into v_a from public.assignments where id = p_assignment;
  if v_a.id is null or not ((select private.is_tutor()) or (v_a.student_id = (select auth.uid()) and (v_a.lesson_id is null or not private.lesson_is_draft(v_a.lesson_id)))) then
    raise exception 'not your work';
  end if;
  select q into v_q from jsonb_array_elements(v_a.questions) q where q ->> 'id' = v_base;
  v_type := coalesce(case when v_var is null then v_q ->> 'type' else v_q -> v_var ->> 'type' end, 'text');
  select k.answers ->> p_key into v_correct from public.assignment_keys k where k.assignment_id = p_assignment;
  if v_correct is null or v_given = '' then return null; end if;
  if v_type = 'number' then
    return coalesce(abs(private.num_of(v_given) - private.num_of(v_correct)) < 0.0001, false);
  end if;
  return private.ans_norm(v_given) = private.ans_norm(v_correct);
end $$;
revoke all on function public.check_answer(uuid, text, text) from public, anon;
grant execute on function public.check_answer(uuid, text, text) to authenticated;

-- 4. View: the right answers, but only for questions he answered in a finished (real) lesson.
create or replace function public.lesson_answers(p_session uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(k.key, k.value), '{}'::jsonb)
    from public.live_sessions s
    join public.assignment_keys ak on ak.assignment_id = s.assignment_id
    cross join lateral jsonb_each_text(ak.answers) k
   where s.id = p_session and s.status = 'ended'
     and ((select private.is_tutor()) or s.student_id = (select auth.uid()))
     and exists (select 1 from public.live_answer_log l where l.session_id = s.id and l.question_key = k.key)
$$;
revoke all on function public.lesson_answers(uuid) from public, anon;
grant execute on function public.lesson_answers(uuid) to authenticated;
