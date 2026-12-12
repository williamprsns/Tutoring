-- Put the moved rows back and restore the old correct flags; then re-apply 20261212174500_number_marking's live_answer.
insert into public.live_answer_log (id, session_id, question_key, answer, correct, ms, at)
  select id, session_id, question_key, answer, correct, ms, at from backup.live_answer_log_moved_202612121815
  on conflict (id) do nothing;
update public.live_answer_log l set correct = b.correct from backup.live_answer_log_202612121815 b where b.id = l.id;
