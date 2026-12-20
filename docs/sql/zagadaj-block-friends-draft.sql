-- REVIEW ONLY; apply after friendship, typing and discovery drafts.
begin;
create or replace function public.zagadaj_set_block(p_other uuid,p_block boolean) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid(); a uuid; b uuid;
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_other is null or p_other=me or p_block is null then raise exception 'Not allowed'; end if;
 a:=least(me,p_other); b:=greatest(me,p_other);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(a::text||':'||b::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('friend:'||a::text||':'||b::text,0));
 if p_block then
 insert into public.zagadaj_blocks(blocker_id,blocked_id) values(me,p_other) on conflict do nothing;
 delete from public.zagraj_friendships where user_a=a and user_b=b;
 delete from public.zagadaj_typing where conversation_id in(select id from public.zagadaj_conversations where user_a=a and user_b=b);
 else
 delete from public.zagadaj_blocks where blocker_id=me and blocked_id=p_other;
 end if;
end $$;
create function public.zagadaj_block_list(p_limit integer default 50,p_offset integer default 0)
returns table(other_id uuid,display_name text,avatar text)
language sql stable security definer set search_path='' as $$
 select b.blocked_id,coalesce(p.display_name,'Gracz'),p.avatar
 from public.zagadaj_blocks b left join public.player_profiles p on p.user_id=b.blocked_id
 where b.blocker_id=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 order by b.blocked_id
 limit least(greatest(coalesce(p_limit,50),1),100)
 offset least(greatest(coalesce(p_offset,0),0),10000)
$$;
revoke all on function public.zagadaj_block_list(integer,integer) from public,anon,authenticated;
grant execute on function public.zagadaj_block_list(integer,integer) to authenticated;
commit;
-- Retain historical messages for participants and reporting.
-- Test lock ordering and concurrent requests, sends, typing and blocks before release.
