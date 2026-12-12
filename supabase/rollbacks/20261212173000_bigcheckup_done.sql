update public.assignments a set status = b.status, completed_at = b.completed_at from backup.assignments_202612121730 b where a.id = b.id and a.id = '256f6191-5c10-4190-81e4-acbd56be9439';
