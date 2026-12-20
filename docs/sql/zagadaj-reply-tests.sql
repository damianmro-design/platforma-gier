begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into public.player_profiles(user_id,display_name) select id,'Reply tester' from auth.users;
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select public.zagadaj_set_privacy('everyone');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
select public.zagadaj_set_privacy('everyone');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.zagadaj_set_privacy('everyone');
select set_config('test.chat',public.zagadaj_open('00000000-0000-0000-0000-000000000002')::text,true);
select set_config('test.other',public.zagadaj_open('00000000-0000-0000-0000-000000000003')::text,true);
select set_config('test.original',public.zagadaj_send(current_setting('test.chat')::uuid,'Original')::text,true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select public.zagadaj_send_reply(current_setting('test.chat')::uuid,'Reply',current_setting('test.original')::bigint);
do $$ begin
 if not exists(select 1 from public.zagadaj_messages where body='Reply' and reply_to_id=current_setting('test.original')::bigint) then raise exception 'Missing reply'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$ begin
 begin
 perform public.zagadaj_send_reply(current_setting('test.other')::uuid,'Cross chat',current_setting('test.original')::bigint);
 exception when raise_exception then if sqlerrm='Not allowed' then return; else raise; end if;
 end;
 raise exception 'Cross chat reply allowed';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
do $$ begin
 begin
 perform public.zagadaj_send_reply(current_setting('test.chat')::uuid,'Intruder',current_setting('test.original')::bigint);
 exception when raise_exception then if sqlerrm='Not allowed' then return; else raise; end if;
 end;
 raise exception 'Intruder reply allowed';
end $$;
reset role;
delete from public.zagadaj_messages where id=current_setting('test.original')::bigint;
do $$ begin
 if not exists(select 1 from public.zagadaj_messages where body='Reply' and reply_to_id is null) then raise exception 'Reply deletion lifecycle failed'; end if;
 if has_function_privilege('anon','public.zagadaj_send_reply(uuid,text,bigint)','execute') then raise exception 'Anonymous reply grant'; end if;
end $$;
rollback;
