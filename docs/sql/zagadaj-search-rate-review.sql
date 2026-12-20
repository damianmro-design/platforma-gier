-- REVIEW ONLY; apply after rate-limit review.
begin;
alter table public.zagadaj_rate_events drop constraint zagadaj_rate_events_kind_check;
alter table public.zagadaj_rate_events add constraint zagadaj_rate_events_kind_check check(kind in ('friend_request','conversation','search'));
create or replace function public.zagadaj_search(p_query text)
returns table(user_id uuid,display_name text,avatar text)
language plpgsql volatile security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if p_query is null or char_length(btrim(p_query)) not between 3 and 80 then return; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagadaj:rate:search:'||me::text,0));
 if (select count(*) from public.zagadaj_rate_events e where e.user_id=me and e.kind='search' and e.created_at>clock_timestamp()-interval '1 minute')>=30 then raise exception 'Rate limit'; end if;
 if (select count(*) from public.zagadaj_rate_events e where e.user_id=me and e.kind='search' and e.created_at>clock_timestamp()-interval '1 hour')>=200 then raise exception 'Rate limit'; end if;
 insert into public.zagadaj_rate_events(user_id,kind) values(me,'search');
 return query select p.user_id,p.display_name,p.avatar
 from public.player_profiles p join public.zagadaj_settings s on s.user_id=p.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and p.user_id<>auth.uid()
 and (s.allow_friend_requests or s.contact_mode='everyone' or (s.contact_mode='friends' and exists(
 select 1 from public.zagraj_friendships f where f.user_a=least(auth.uid(),p.user_id) and f.user_b=greatest(auth.uid(),p.user_id) and f.status='accepted')))
 and char_length(btrim(p_query)) between 3 and 80
 and strpos(lower(p.display_name),lower(btrim(p_query)))>0
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=p.user_id))
 order by p.display_name,p.user_id limit 20;
end $$;
revoke all on function public.zagadaj_search(text) from public,anon,authenticated;
grant execute on function public.zagadaj_search(text) to authenticated;
commit;
-- Limits apply to committed valid searches, including zero results.
-- Distributed scraping and failed requests require additional gateway controls.
