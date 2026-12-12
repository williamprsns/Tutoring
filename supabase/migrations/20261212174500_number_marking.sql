-- Number answers: read the number out of what he typed, so "£36", "900g", "65.3 s" and "£45#" mark as 36, 900, 65.3, 45.
-- Before, anything that wasn't a bare number was marked wrong. Same fix for live lessons and homework.
create table backup.live_responses_202612121745 as select * from public.live_responses where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92';
create table backup.live_answer_log_202612121745 as select * from public.live_answer_log where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92';
create table backup.live_marks_202612121745 as select * from public.live_marks where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92';

create or replace function private.num_of(p text) returns numeric language sql immutable set search_path = '' as $$
  select nullif(substring(replace(replace(coalesce(p, ''), ',', ''), '−', '-') from '-?[0-9]*\.?[0-9]+'), '')::numeric
$$;

do $$
declare d text; n text;
begin
  foreach n in array array['public.live_answer(uuid,text,text,boolean,integer)', 'public.submit_attempt(uuid,jsonb,jsonb)'] loop
    d := pg_get_functiondef(n::regprocedure);
    if position($x$abs(replace(v_given, ',', '')::numeric - replace(v_correct, ',', '')::numeric) < 0.0001$x$ in d) = 0 then
      raise exception 'marking line not found in %', n;
    end if;
    d := replace(d, $x$abs(replace(v_given, ',', '')::numeric - replace(v_correct, ',', '')::numeric) < 0.0001$x$,
                    $x$coalesce(abs(private.num_of(v_given) - private.num_of(v_correct)) < 0.0001, false)$x$);
    execute d;
  end loop;
end $$;

-- Lesson 1: three right answers the old marking rejected (£36, £45#, 900g).
update public.live_responses set correct = true
 where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92' and question_key in ('q9', 'q9.challenge', 'q20') and correct = false;
update public.live_answer_log set correct = true
 where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92' and question_key in ('q9', 'q9.challenge', 'q20') and correct = false
   and answer in ('£36', '£45#', '900g');
-- Those two marks were filled in automatically from the wrong marking; both were quick and right.
update public.live_marks set rag = 'green', updated_at = now()
 where session_id = '632e5419-da67-484e-83b2-8b27c8d6dd92' and question_id in ('q9', 'q20');
