update public.bank_questions b set steps = k.steps, challenge = k.challenge from backup.bank_questions_202612121105 k where k.id = b.id;
alter table public.bank_questions rename column iseb_core to iseb_core_retired_20261212;
alter function private.iseb_fits(text, text, int) rename to iseb_fits_retired_20261212;
