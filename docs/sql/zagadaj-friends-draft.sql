-- REVIEW ONLY; requires foundation and privacy drafts.
begin;
create table public.zagraj_friendships(
 user_a uuid not null references auth.users(id) on delete cascade,
 user_b uuid not null references auth.users(id) on delete cascade,
 requested_by uuid not null,
 status text not null default 'pending' check(status in ('pending','accepted')),
 created_at timestamptz not null default now(),
 primary key(user_a,user_b),
 check(user_a<user_b),check(requested_by in(user_a,user_b))
);
alter table public.zagraj_friendships enable row level security;
revoke all on public.zagraj_friendships from public,anon,authenticated;
grant select on public.zagraj_friendships to authenticated;
create policy friendship_participant on public.zagraj_friendships for select to authenticated using(auth.uid() in(user_a,user_b) and coalesce(auth.jwt()->>'is_anonymous','true')='false');
create function public.zagraj_friend_action(p_other uuid,p_action text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
 if me is null or p_other is null or me=p_other or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 a:=least(me,p_other); b:=greatest(me,p_other);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend:'||a::text||':'||b::text,0));
 if p_action='remove' then delete from public.zagraj_friendships where user_a=a and user_b=b; return; end if;
 if exists(select 1 from public.zagadaj_blocks where (blocker_id,blocked_id) in ((a,b),(b,a))) then raise exception 'Not allowed'; end if;
 if p_action='request' then
 if not exists(select 1 from public.player_profiles where user_id=me) or not exists(select 1 from public.player_profiles where user_id=p_other) then raise exception 'Not allowed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend-request:'||me::text,0));
 if (select count(*) from public.zagraj_friendships where requested_by=me and status='pending')>=30 then raise exception 'Too many pending requests'; end if;
 insert into public.zagraj_friendships(user_a,user_b,requested_by) values(a,b,me) on conflict do nothing;
 elsif p_action='accept' then
 update public.zagraj_friendships set status='accepted' where user_a=a and user_b=b and requested_by=p_other and status='pending';
 if not found then raise exception 'No incoming request'; end if;
 else raise exception 'Invalid action'; end if;
end $$;
revoke all on function public.zagraj_friend_action(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_friend_action(uuid,text) to authenticated;
commit;
-- Before release: durable request rate limits (including deleted requests), block synchronization,
-- opt-in discovery/request preferences, safe friend list RPC and authorization/concurrency tests.
