-- REVIEW ONLY; apply after search privacy and friendship drafts.
begin;
alter table public.zagadaj_settings add column allow_friend_requests boolean not null default false;
create function public.zagraj_set_friend_discovery(p_allow boolean) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or p_allow is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||me::text,0));
 insert into public.zagadaj_settings(user_id,allow_friend_requests) values(me,p_allow) on conflict(user_id) do update set allow_friend_requests=excluded.allow_friend_requests;
end $$;
create function public.zagraj_enforce_friend_request() returns trigger language plpgsql security definer set search_path='' as $$
declare recipient uuid;
begin
 recipient:=case when new.requested_by=new.user_a then new.user_b else new.user_a end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:privacy:'||recipient::text,0));
 if not exists(select 1 from public.zagadaj_settings where user_id=recipient and allow_friend_requests) then raise exception 'Not allowed'; end if;
 return new;
end $$;
create trigger zagraj_friend_request_privacy before insert on public.zagraj_friendships for each row execute function public.zagraj_enforce_friend_request();
create or replace function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid()
 and (s.allow_friend_requests or s.contact_mode='everyone' or (s.contact_mode='friends' and exists(
 select 1 from public.zagraj_friendships f where f.user_a=least(auth.uid(),p.user_id) and f.user_b=greatest(auth.uid(),p.user_id) and f.status='accepted')))
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20
$$;
revoke all on function public.zagraj_set_friend_discovery(boolean),public.zagraj_enforce_friend_request() from public,anon,authenticated;
grant execute on function public.zagraj_set_friend_discovery(boolean) to authenticated;
commit;
-- Existing pending requests remain actionable. Verify concurrent privacy changes,
-- duplicate requests, search rate limits, and UI capability hints before release.
