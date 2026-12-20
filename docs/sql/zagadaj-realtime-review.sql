-- REVIEW ONLY: apply after MVP migration in isolated Supabase environment.
begin;
do $$
begin
 if not exists(select 1 from pg_publication where pubname='supabase_realtime') then
   raise exception 'Supabase Realtime publication missing; verify environment';
 end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='zagadaj_messages') then
   alter publication supabase_realtime add table public.zagadaj_messages;
 end if;
end $$;
commit;
-- Only messages are published by this migration. Existing participant SELECT RLS
-- remains mandatory. Verify authenticated participant and unrelated subscriber
-- delivery using real Supabase JWTs before release. Never expose service role keys.
