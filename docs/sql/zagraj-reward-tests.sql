begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into public.player_profiles(user_id,display_name) select id,'Reward tester' from auth.users;
do $$ begin
 if has_function_privilege('authenticated','public.zagraj_sync_reward_level(uuid,integer)','execute') or has_function_privilege('anon','public.zagraj_sync_reward_level(uuid,integer)','execute') or has_table_privilege('authenticated','public.zagraj_reward_levels','insert,update,delete') then raise exception 'Reward escalation privilege'; end if;
 if not has_function_privilege('service_role','public.zagraj_sync_reward_level(uuid,integer)','execute') then raise exception 'Missing trusted sync grant'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select public.zagadaj_set_privacy('everyone');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.zagadaj_set_privacy('everyone');
select set_config('test.chat',public.zagadaj_open('00000000-0000-0000-0000-000000000002')::text,true);
select set_config('test.msg',public.zagadaj_send(current_setting('test.chat')::uuid,'Reward test')::text,true);
select public.zagadaj_set_reaction(current_setting('test.msg')::bigint,'🎮');
do $$ begin
 if public.zagraj_my_reward_level()<>1 then raise exception 'Incorrect default level'; end if;
 begin
 perform public.zagadaj_set_reaction(current_setting('test.msg')::bigint,'🏆');
 exception when raise_exception then if sqlerrm='Not allowed' then return; else raise; end if;
 end;
 raise exception 'Locked reaction accepted';
end $$;
reset role;
set local role service_role;
select public.zagraj_sync_reward_level('00000000-0000-0000-0000-000000000001',3);
select public.zagraj_sync_reward_level('00000000-0000-0000-0000-000000000001',2);
reset role;
set local role authenticated;
do $$ begin if public.zagraj_my_reward_level()<>3 then raise exception 'Reward level regressed'; end if; end $$;
select public.zagadaj_set_reaction(current_setting('test.msg')::bigint,'🤯');
do $$ begin
 if (select count(*) from public.zagadaj_reactions where message_id=current_setting('test.msg')::bigint)<>1 or not exists(select 1 from public.zagadaj_reactions where emoji='🤯') then raise exception 'Reaction replacement failed'; end if;
end $$;
select public.zagadaj_set_reaction(current_setting('test.msg')::bigint,null);
do $$ begin if exists(select 1 from public.zagadaj_reactions) then raise exception 'Reaction removal failed'; end if; end $$;
rollback;
