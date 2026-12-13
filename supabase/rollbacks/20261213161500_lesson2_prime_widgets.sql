update public.assignments a set questions = b.questions from backup.assignments_202612131600 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612131600 b where b.assignment_id = k.assignment_id;
insert into public.visual_links select * from backup.visual_links_202612131600 on conflict do nothing;
update public.bank_questions set archived = true where origin like 'Lesson 2 draft: primes q%';
