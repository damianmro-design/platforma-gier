begin;
create function public.zagraj_visible_profile_frame(p_other uuid) returns text language sql stable security definer set search_path='' as $$
 select coalesce((select s.frame_id from public.zagraj_profile_frame_selection s
 join public.zagraj_profile_frame_catalog c on c.id=s.frame_id
 left join public.zagraj_reward_levels l on l.user_id=s.user_id
 where s.user_id=p_other and c.unlock_level<=coalesce(l.verified_level,1)
 and auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and (p_other=auth.uid() or (
 not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p_other) or (b.blocker_id=p_other and b.blocked_id=auth.uid()))
 and exists(select 1 from public.zagraj_friendships f where f.status='accepted' and ((f.user_a=auth.uid() and f.user_b=p_other) or (f.user_b=auth.uid() and f.user_a=p_other)))
 ))),'classic')
$$;
revoke all on function public.zagraj_visible_profile_frame(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_visible_profile_frame(uuid) to authenticated;
commit;
