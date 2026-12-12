-- William, 12 Dec: Q37 Challenge no longer limited to swimmers.
create table if not exists backup.assignments_202612121245 as select * from public.assignments where id = '256f6191-5c10-4190-81e4-acbd56be9439';
create table if not exists backup.bank_questions_202612121245 as select * from public.bank_questions where id = 'Q0037';
update public.assignments set questions = (
  select jsonb_agg(case when x.q->>'id' = 'q37'
    then jsonb_set(x.q, '{challenge,prompt}', to_jsonb('If you could invent anything, what would it be, and how would you test it?'::text))
    else x.q end order by x.i)
  from jsonb_array_elements(questions) with ordinality x(q, i))
where id = '256f6191-5c10-4190-81e4-acbd56be9439';
update public.bank_questions set challenge = jsonb_set(challenge, '{prompt}', to_jsonb('If you could invent anything, what would it be, and how would you test it?'::text)) where id = 'Q0037';
