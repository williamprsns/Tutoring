-- Never delete: archive the eight science questions and cancel the draft (its assignment stays hidden while it's a draft).
update public.bank_questions set archived = true where origin like 'Lesson 2 draft: science %';
update public.lessons set status = 'cancelled' where title = 'Lesson 2: Primes, shapes and reasoning' and status = 'draft';
