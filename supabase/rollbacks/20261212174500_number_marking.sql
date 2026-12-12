update public.live_responses r set correct = b.correct from backup.live_responses_202612121745 b where r.session_id = b.session_id and r.question_key = b.question_key;
update public.live_marks m set rag = b.rag from backup.live_marks_202612121745 b where m.session_id = b.session_id and m.question_id = b.question_id;
-- To restore the old marking, replace coalesce(abs(private.num_of(v_given) - private.num_of(v_correct)) < 0.0001, false)
-- with abs(replace(v_given, ',', '')::numeric - replace(v_correct, ',', '')::numeric) < 0.0001 in live_answer and submit_attempt.
