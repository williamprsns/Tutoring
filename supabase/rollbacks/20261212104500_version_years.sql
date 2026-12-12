-- Restore years/steps/challenge as they were, then retire the column by rename (never drop).
update public.bank_questions b set years = k.years, steps = k.steps, challenge = k.challenge
from backup.bank_questions_202612121045 k where k.id = b.id;
alter table public.bank_questions rename column year_core to year_core_retired_20261212;
