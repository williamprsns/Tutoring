-- Never delete: archive the new questions instead.
update public.bank_questions set archived = true where id in ('Q0169','Q0170','Q0171','Q0172','Q0173','Q0174');
