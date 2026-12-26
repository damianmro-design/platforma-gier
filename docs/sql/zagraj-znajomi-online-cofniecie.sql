-- Cofa zagraj-znajomi-online.sql. Nie zmienia ustawień zapisanych przez graczy.
begin;
alter table public.zagadaj_settings alter column share_activity set default false;
drop function if exists public.zagraj_friends_online();
create or replace function public.zagadaj_heartbeat() returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 if not exists(select 1 from public.zagadaj_settings where user_id=me and share_activity and contact_mode='everyone') then return; end if;
 insert into public.zagadaj_activity(user_id,seen_at) values(me,clock_timestamp()) on conflict(user_id) do update set seen_at=excluded.seen_at where zagadaj_activity.seen_at<clock_timestamp()-interval '30 seconds';
end $$;
create or replace function public.zagadaj_is_active(p_conversation uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.zagadaj_conversations c
 join public.zagadaj_activity a on a.user_id=case when c.user_a=auth.uid() then c.user_b else c.user_a end
 join public.zagadaj_settings s on s.user_id=a.user_id
 where c.id=p_conversation and auth.uid() in(c.user_a,c.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and s.share_activity and s.contact_mode='everyone'
 and a.seen_at>now()-interval '90 seconds'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((c.user_a,c.user_b),(c.user_b,c.user_a))))
$$;
commit;
