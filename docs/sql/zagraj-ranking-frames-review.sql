begin;
-- Review only: explicit opt-in for ranking cosmetics, separate from friend visibility.
alter table public.zagraj_profile_frame_selection add column show_in_ranking boolean not null default false;
create function public.zagraj_set_ranking_frame_visibility(p_show boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' or p_show is null then raise exception 'Not allowed'; end if;
 insert into public.zagraj_profile_frame_selection(user_id,frame_id,show_in_ranking) values(auth.uid(),'classic',p_show)
 on conflict(user_id) do update set show_in_ranking=excluded.show_in_ranking;
end $$;
revoke all on function public.zagraj_set_ranking_frame_visibility(boolean) from public,anon,authenticated;
grant execute on function public.zagraj_set_ranking_frame_visibility(boolean) to authenticated;
create function public.zagraj_ranking_frames(p_keys text[]) returns table(ranking_key text,frame_id text) language sql stable security definer set search_path='' as $$
 select pg_catalog.md5(s.user_id::text||':partyplay-ranking-v1'),s.frame_id
 from public.zagraj_profile_frame_selection s
 join public.zagraj_profile_frame_catalog c on c.id=s.frame_id
 left join public.zagraj_reward_levels l on l.user_id=s.user_id
 join auth.users u on u.id=s.user_id
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and pg_catalog.cardinality(p_keys)<=51
 and pg_catalog.md5(s.user_id::text||':partyplay-ranking-v1')=any(p_keys)
 and coalesce(u.is_anonymous,false)=false and u.deleted_at is null
 and c.unlock_level<=coalesce(l.verified_level,1)
 and (s.user_id=auth.uid() or (s.show_in_ranking and not exists(select 1 from public.zagadaj_blocks b where (b.blocker_id=auth.uid() and b.blocked_id=s.user_id) or (b.blocked_id=auth.uid() and b.blocker_id=s.user_id))))
$$;
revoke all on function public.zagraj_ranking_frames(text[]) from public,anon,authenticated;
grant execute on function public.zagraj_ranking_frames(text[]) to authenticated;
commit;
