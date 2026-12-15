update public.bank_questions q set type = b.type, prompt = b.prompt, answer = b.answer, widget = b.widget, hints = b.hints, steps = b.steps, challenge = b.challenge from backup.bank_questions_202612151815 b where b.id = q.id;
update public.assignments a set questions = b.questions from backup.assignments_202612151815 b where b.id = a.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612151815 b where b.assignment_id = k.assignment_id;
insert into public.visual_links select * from backup.visual_links_202612151815 on conflict do nothing;
