update public.assignments a set questions = b.questions from backup.assignments_202612121107 b where a.id = b.id;
update public.bank_questions q set year_core = b.year_core, years = b.years, steps = b.steps, challenge = b.challenge
from backup.bank_questions_202612121107 b where q.id = b.id and q.id between 'Q0025' and 'Q0036';
