-- Review only. Trusted server synchronization, never callable by a player.
begin;
create function public.zagraj_sync_reward_level(p_user uuid,p_level integer) returns integer
language plpgsql security definer set search_path='' as $$
declare result integer;
begin
 if p_user is null or p_level is null or p_level not between 1 and 15 then raise exception 'Invalid reward level'; end if;
 insert into public.zagraj_reward_levels(user_id,verified_level) values(p_user,p_level)
 on conflict(user_id) do update set verified_level=greatest(zagraj_reward_levels.verified_level,excluded.verified_level)
 returning verified_level into result;
 return result;
end $$;
revoke all on function public.zagraj_sync_reward_level(uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.zagraj_sync_reward_level(uuid,integer) to service_role;
create function public.zagraj_my_reward_level() returns integer
language sql stable security definer set search_path='' as $$
 select case when auth.uid() is not null and coalesce(auth.jwt()->>'is_anonymous','true')='false'
 then coalesce((select verified_level from public.zagraj_reward_levels where user_id=auth.uid()),1) else null end
$$;
revoke all on function public.zagraj_my_reward_level() from public,anon,authenticated;
grant execute on function public.zagraj_my_reward_level() to authenticated;
commit;
