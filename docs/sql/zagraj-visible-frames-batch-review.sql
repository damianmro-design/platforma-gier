begin;
create function public.zagraj_visible_profile_frames(p_users uuid[]) returns table(user_id uuid,frame_id text) language sql stable security definer set search_path='' as $$
 select u.id,public.zagraj_visible_profile_frame(u.id)
 from (select distinct x.id from pg_catalog.unnest(p_users) as x(id) where x.id is not null limit 50) u
 where auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 and pg_catalog.cardinality(p_users)<=50
$$;
revoke all on function public.zagraj_visible_profile_frames(uuid[]) from public,anon,authenticated;
grant execute on function public.zagraj_visible_profile_frames(uuid[]) to authenticated;
commit;
