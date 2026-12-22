begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
set local role service_role;
select public.zagraj_sync_reward_level('00000000-0000-0000-0000-000000000001',5);
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.zagraj_select_profile_frame('fire');
do $$ begin
 if public.zagraj_visible_profile_frame(auth.uid()) <> 'fire' then raise exception 'Own frame missing'; end if;
 begin
  perform public.zagraj_select_profile_frame('legendary');
  raise exception 'Locked frame accepted';
 exception when others then
  if sqlerrm='Locked frame accepted' then raise; end if;
 end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 if public.zagraj_visible_profile_frame('00000000-0000-0000-0000-000000000001') <> 'classic' then raise exception 'Private frame exposed'; end if;
 if exists(select 1 from public.zagraj_ranking_frames(array[md5('00000000-0000-0000-0000-000000000001:partyplay-ranking-v1')])) then raise exception 'Ranking opt-in bypass'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.zagraj_set_ranking_frame_visibility(true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 if not exists(select 1 from public.zagraj_ranking_frames(array[md5('00000000-0000-0000-0000-000000000001:partyplay-ranking-v1')]) where frame_id='fire') then raise exception 'Opt-in frame missing'; end if;
end $$;
select public.zagadaj_set_block('00000000-0000-0000-0000-000000000001',true);
do $$ begin
 if exists(select 1 from public.zagraj_ranking_frames(array[md5('00000000-0000-0000-0000-000000000001:partyplay-ranking-v1')])) then raise exception 'Blocked frame exposed'; end if;
end $$;
rollback;
