-- Lesson 1 data check: ZiChen pressed Submit many times on some questions (up to 42 times).
-- Keep each different answer once (his first time), move repeats and slips after a right answer to backup,
-- count his first "£45" as right, and stop identical resubmissions being logged again.
create table if not exists backup.live_answer_log_202612121815 as table public.live_answer_log;

create or replace function private.ans_norm(t text) returns text language sql immutable set search_path = '' as $$
  select case when trim(t) ~ '^[£$]?\s*-?[0-9][0-9,]*(\.[0-9]+)?\s*[a-z#%]*$'
              then private.num_of(t)::text
              else lower(trim(regexp_replace(t, '\s+', ' ', 'g'))) end
$$;

create table if not exists backup.live_answer_log_moved_202612121815 as
with l as (
  select a.*,
         row_number() over (partition by session_id, question_key, private.ans_norm(answer) order by at) as rep,
         bool_or(correct) over (partition by session_id, question_key order by at rows between unbounded preceding and 1 preceding) as had_right
    from public.live_answer_log a
   where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92')
select id, session_id, question_key, answer, correct, ms, at,
       case when rep > 1 then 'repeat' else 'slip after a right answer' end as why
  from l where rep > 1 or (coalesce(had_right, false) and correct is false);

delete from public.live_answer_log where id in (select id from backup.live_answer_log_moved_202612121815);

update public.live_answer_log set correct = true
 where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92' and question_key = 'q9.challenge';

-- From now on: the same answer sent again for the same question isn't logged twice.
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.live_answer'::regproc);
  d := replace(d,
    'insert into public.live_answer_log (session_id, question_key, answer, correct, ms)',
    'if exists (select 1 from (select l.answer from public.live_answer_log l where l.session_id = p_session and l.question_key = p_key order by l.at desc limit 1) z where private.ans_norm(z.answer) = private.ans_norm(v_given)) then null; else
    insert into public.live_answer_log (session_id, question_key, answer, correct, ms)');
  d := replace(d, 'values (p_session, p_key, left(v_given, 2000), v_ok, p_ms);', 'values (p_session, p_key, left(v_given, 2000), v_ok, p_ms); end if;');
  execute d;
end $do$;
