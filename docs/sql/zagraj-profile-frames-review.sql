begin;
create table public.zagraj_profile_frame_catalog(id text primary key,unlock_level integer not null check(unlock_level between 1 and 15));
insert into public.zagraj_profile_frame_catalog values ('classic',1),('neon',3),('fire',5),('electric',7),('gold',10),('legendary',15);
alter table public.zagraj_profile_frame_catalog enable row level security;
revoke all on public.zagraj_profile_frame_catalog from public,anon,authenticated;
create table public.zagraj_profile_frame_selection(user_id uuid primary key references auth.users(id) on delete cascade,frame_id text not null references public.zagraj_profile_frame_catalog(id));
alter table public.zagraj_profile_frame_selection enable row level security;
revoke all on public.zagraj_profile_frame_selection from public,anon,authenticated;
grant select on public.zagraj_profile_frame_selection to authenticated;
create policy own_frame_selection on public.zagraj_profile_frame_selection for select to authenticated using(user_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','true')='false');
create function public.zagraj_select_profile_frame(p_frame text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if me is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'Not allowed'; end if;
 if not exists(select 1 from public.zagraj_profile_frame_catalog c where c.id=p_frame and c.unlock_level<=coalesce((select verified_level from public.zagraj_reward_levels where user_id=me),1)) then raise exception 'Not allowed'; end if;
 insert into public.zagraj_profile_frame_selection(user_id,frame_id) values(me,p_frame) on conflict(user_id) do update set frame_id=excluded.frame_id;
end $$;
revoke all on function public.zagraj_select_profile_frame(text) from public,anon,authenticated;
grant execute on function public.zagraj_select_profile_frame(text) to authenticated;
commit;
