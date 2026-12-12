update public.live_responses r set ms = b.ms from backup.live_responses_202612121825 b where b.session_id = r.session_id and b.question_key = r.question_key;
-- topic_stats / live_answer: re-run the previous definitions from 20261212170000_game_attempts_progress.sql and 20261212181500_dedupe_lesson1_answers.sql.
