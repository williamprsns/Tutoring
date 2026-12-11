-- Rollback: keep the rows, move them out of the library into backup.
create table if not exists backup.visuals_phet_rollback as select * from public.visuals where kind = 'phet';
update public.visuals set kind = 'phet_retired' where kind = 'phet';
