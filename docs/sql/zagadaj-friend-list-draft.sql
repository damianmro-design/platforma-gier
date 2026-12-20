-- REVIEW ONLY; requires friendship draft.
begin;
create function public.zagraj_friend_list(p_limit integer default 50,p_offset integer default 0)
returns table(other_id uuid,display_name text,avatar text,relationship text)
language sql stable security definer set search_path='' as $$
 select p.user_id,p.display_name,p.avatar,
 case when f.status='accepted' then 'friend' when f.requested_by=auth.uid() then 'outgoing' else 'incoming' end
 from public.zagraj_friendships f
 join public.player_profiles p on p.user_id=case when f.user_a=auth.uid() then f.user_b else f.user_a end
 where auth.uid() in(f.user_a,f.user_b)
 and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id,b.blocked_id) in ((f.user_a,f.user_b),(f.user_b,f.user_a)))
 order by f.created_at desc,p.user_id
 limit least(greatest(coalesce(p_limit,50),1),100)
 offset least(greatest(coalesce(p_offset,0),0),10000)
$$;
revoke all on function public.zagraj_friend_list(integer,integer) from public,anon,authenticated;
grant execute on function public.zagraj_friend_list(integer,integer) to authenticated;
commit;
