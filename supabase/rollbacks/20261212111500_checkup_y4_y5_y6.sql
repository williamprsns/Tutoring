update public.assignments a set questions = b.questions from backup.assignments_202612121115 b where a.id = b.id;
update public.assignment_keys k set answers = b.answers from backup.assignment_keys_202612121115 b where k.assignment_id = b.assignment_id;
update public.bank_questions q set prompt = b.prompt, type = b.type, options = b.options, hints = b.hints, pic = b.pic, pen = b.pen, answer = b.answer,
  year_core = b.year_core, years = b.years, steps = b.steps, challenge = b.challenge, iseb_core = b.iseb_core
from backup.bank_questions_202612121115 b where q.id = b.id;
