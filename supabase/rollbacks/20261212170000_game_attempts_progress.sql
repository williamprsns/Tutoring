-- New columns are nullable/defaulted and unused by older code; leave them. Restore topic_stats to its previous shape
-- from supabase/migrations/20261210223000_topics_insights_notes.sql (re-run that function's definition) and
-- move pupil_progress out of the way:
alter function public.pupil_progress(uuid) rename to pupil_progress_rolled_back;
