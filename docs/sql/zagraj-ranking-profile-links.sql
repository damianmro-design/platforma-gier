begin;
-- Linki z rankingu do profilu publicznego. Klucz rankingu nie jest identyfikatorem konta,
-- więc zalogowany gracz dostaje identyfikator tylko dla graczy z rankingu (max 51),
-- z pominięciem kont anonimowych, usuniętych i zablokowanych w obie strony.
create or replace function public.zagraj_ranking_profile_ids(p_keys text[])
returns table(ranking_key text, user_id uuid)
language sql stable security definer set search_path='' as $$
 select pg_catalog.md5(u.id::text||':partyplay-ranking-v1'), u.id
 from auth.users u
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and pg_catalog.cardinality(p_keys)<=51
 and pg_catalog.md5(u.id::text||':partyplay-ranking-v1')=any(p_keys)
 and coalesce(u.is_anonymous,false)=false and u.deleted_at is null
 and not exists(select 1 from public.zagadaj_blocks b
   where (b.blocker_id=auth.uid() and b.blocked_id=u.id) or (b.blocked_id=auth.uid() and b.blocker_id=u.id))
$$;
revoke all on function public.zagraj_ranking_profile_ids(text[]) from public,anon,authenticated;
grant execute on function public.zagraj_ranking_profile_ids(text[]) to authenticated;
commit;
