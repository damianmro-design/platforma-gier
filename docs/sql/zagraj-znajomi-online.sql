-- Zaakceptowane przez właściciela 26.12.2026.
-- Status online: domyślnie włączony, widoczny tylko dla znajomych, każdy może go ukryć.
-- Wcześniejszy, świadomy wybór „ukryj” zostaje bez zmian. Cofnięcie: zagraj-znajomi-online-cofniecie.sql
begin;
alter table public.zagadaj_settings alter column share_activity set default true;

create or replace function public.zagadaj_heartbeat() returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 -- Pierwszy sygnał zakłada wiersz z ustawieniami domyślnymi. Nie nadpisuje wyboru gracza.
 insert into public.zagadaj_settings(user_id) values(me) on conflict(user_id) do nothing;
 if not exists(select 1 from public.zagadaj_settings where user_id=me and share_activity and contact_mode<>'none') then return; end if;
 insert into public.zagadaj_activity(user_id,seen_at) values(me,clock_timestamp()) on conflict(user_id) do update set seen_at=excluded.seen_at where zagadaj_activity.seen_at<clock_timestamp()-interval '30 seconds';
end $$;

create or replace function public.zagadaj_is_active(p_conversation uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.zagadaj_conversations c
 join public.zagadaj_activity a on a.user_id=case when c.user_a=auth.uid() then c.user_b else c.user_a end
 join public.zagadaj_settings s on s.user_id=a.user_id
 where c.id=p_conversation and auth.uid() in(c.user_a,c.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and s.share_activity and s.contact_mode<>'none'
 and exists(select 1 from public.zagraj_friendships f where f.user_a=c.user_a and f.user_b=c.user_b and f.status='accepted')
 and a.seen_at>now()-interval '90 seconds'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a))))
$$;

-- Zwraca wyłącznie zaakceptowanych znajomych, bez godziny ostatniej aktywności.
create or replace function public.zagraj_friends_online() returns table(user_id uuid) language sql stable security definer set search_path='' as $$
 select a.user_id from public.zagraj_friendships f
 join public.zagadaj_activity a on a.user_id=case when f.user_a=auth.uid() then f.user_b else f.user_a end
 join public.zagadaj_settings s on s.user_id=a.user_id
 where auth.uid() in(f.user_a,f.user_b) and f.status='accepted'
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and s.share_activity and s.contact_mode<>'none'
 and a.seen_at>now()-interval '90 seconds'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((f.user_a,f.user_b),(f.user_b,f.user_a)))
$$;
revoke all on function public.zagraj_friends_online() from public,anon,authenticated;
grant execute on function public.zagraj_friends_online() to authenticated;
commit;
