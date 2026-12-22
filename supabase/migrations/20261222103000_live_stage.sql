-- Live lessons without a start button (William, 22 Dec 2026): the lesson appears at the top of ZiChen's dashboard as soon
-- as William starts it, and only shows what William puts there.
--   stage   'ready' (nothing yet), 'question', 'choice' (two questions, he taps one), 'game'
--   choices the two on offer, e.g. [{"q":"q4","v":"core"},{"q":"q5","v":"core"}]
--   explain William has asked him to explain his thinking
-- Additive: the default 'question' is how every earlier session worked.
-- Rollback: supabase/rollbacks/20261222103000_live_stage.sql
alter table public.live_sessions
  add column if not exists stage text not null default 'question',
  add column if not exists choices jsonb,
  add column if not exists explain boolean not null default false;
alter table public.live_sessions drop constraint if exists live_sessions_stage_check;
alter table public.live_sessions add constraint live_sessions_stage_check check (stage in ('ready', 'question', 'choice', 'game'));

-- He taps one of the two. Only his own live lesson (or William's practice run), only while the choice is showing,
-- and only one of the two on offer. The row lock means a late tap can't undo William moving on.
create or replace function public.live_choose(p_session uuid, p_q text, p_v text)
returns void language plpgsql security definer set search_path to '' as $$
declare v_s public.live_sessions; v_q jsonb;
begin
  select * into v_s from public.live_sessions where id = p_session for update;
  if v_s.id is null or v_s.status <> 'live'
     or not (coalesce(v_s.student_id = (select auth.uid()), false) or (v_s.practice and private.is_tutor())) then
    raise exception 'not your live lesson';
  end if;
  if v_s.stage <> 'choice' or not coalesce(v_s.choices @> jsonb_build_array(jsonb_build_object('q', p_q, 'v', p_v)), false) then
    raise exception 'that choice has closed';
  end if;
  select q into v_q from public.assignments a, jsonb_array_elements(a.questions) q where a.id = v_s.assignment_id and q ->> 'id' = p_q;
  if v_q is null then raise exception 'no such question'; end if;
  update public.live_sessions set stage = 'question', question_id = p_q, variant = p_v, hints_shown = 0, visual = null, game = null,
    explain = false, question_started_at = now(),
    pen = coalesce((case when p_v = 'core' then v_q ->> 'pen' else v_q -> p_v ->> 'pen' end)::boolean, false)
   where id = p_session;
end $$;
revoke all on function public.live_choose(uuid, text, text) from public, anon;
grant execute on function public.live_choose(uuid, text, text) to authenticated;
