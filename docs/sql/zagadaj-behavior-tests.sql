-- Isolated CI database only.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into public.player_profiles(user_id,display_name) select id,'Test '||right(id::text,1) from auth.users;
set local role authenticated;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select public.zagadaj_set_privacy('everyone');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.zagadaj_set_privacy('everyone');
select set_config('test.chat',public.zagadaj_open('00000000-0000-0000-0000-000000000002')::text,true);
select public.zagadaj_send(current_setting('test.chat')::uuid,'Test private message');
do $$ begin
 if (select count(*) from public.zagadaj_messages)<>1 then raise exception 'Sender cannot read message'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
do $$ begin
 if exists(select 1 from public.zagadaj_messages) or exists(select 1 from public.zagadaj_conversations) then raise exception 'Private data leak'; end if;
 begin
 perform public.zagadaj_send(current_setting('test.chat')::uuid,'Intruder');
 exception when others then return;
 end;
 raise exception 'Intruder send allowed';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 if (select count(*) from public.zagadaj_messages)<>1 then raise exception 'Recipient cannot read message'; end if;
 if public.zagadaj_unread_count()<>1 then raise exception 'Unread mismatch'; end if;
end $$;
select public.zagadaj_mark_read(current_setting('test.chat')::uuid,(select max(id) from public.zagadaj_messages));
do $$ begin if public.zagadaj_unread_count()<>0 then raise exception 'Read state mismatch'; end if; end $$;
select public.zagadaj_set_block('00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$ begin
 begin
 perform public.zagadaj_send(current_setting('test.chat')::uuid,'Blocked');
 exception when others then return;
 end;
 raise exception 'Blocked send allowed';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select public.zagadaj_set_block('00000000-0000-0000-0000-000000000001',false);
select public.zagraj_set_friend_discovery(true);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','request');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin if public.zagraj_notification_count()<>1 then raise exception 'Missing request notice'; end if; end $$;
select public.zagraj_friend_action('00000000-0000-0000-0000-000000000001','accept');
do $$ begin if public.zagraj_notification_count()<>0 then raise exception 'Stale request notice'; end if; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$ begin if public.zagraj_notification_count()<>1 then raise exception 'Missing acceptance notice'; end if; end $$;
select public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','remove');
do $$ begin if public.zagraj_notification_count()<>0 then raise exception 'Stale acceptance notice'; end if; end $$;
select public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','request');
select public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','remove');
select public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','request');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin if public.zagraj_notification_count()<>1 then raise exception 'Duplicate request notice'; end if; end $$;
-- Search quota: 30 successful requests per minute, including empty results.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
do $$ begin
 for i in 1..30 loop perform public.zagadaj_search('nonexistent'); end loop;
 begin
 perform public.zagadaj_search('nonexistent');
 exception when others then
 if sqlerrm not ilike '%limit%' then raise; end if;
 return;
 end;
 raise exception 'Search quota bypass';
end $$;
-- Existing conversation has one message from A.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$ begin
 for i in 1..19 loop perform public.zagadaj_send(current_setting('test.chat')::uuid,'Quota test'); end loop;
 begin
 perform public.zagadaj_send(current_setting('test.chat')::uuid,'Over quota');
 exception when others then
 if sqlerrm not ilike '%limit%' then raise; end if;
 return;
 end;
 raise exception 'Message quota bypass';
end $$;
-- A has created three successful requests; remove pending and repeat 17 times.
select public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','remove');
do $$ begin
 for i in 1..17 loop
 perform public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','request');
 perform public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','remove');
 end loop;
 begin
 perform public.zagraj_friend_action('00000000-0000-0000-0000-000000000002','request');
 exception when others then
 if sqlerrm not ilike '%limit%' then raise; end if;
 return;
 end;
 raise exception 'Friend request quota bypass';
end $$;
-- Recipient opts out; even an existing conversation cannot receive new messages.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select public.zagadaj_set_privacy('none');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
do $$ begin
 begin
 perform public.zagadaj_open('00000000-0000-0000-0000-000000000002');
 exception when others then return;
 end;
 raise exception 'Opt-out ignored for new conversation';
end $$;
-- Anonymous authenticated sessions must not see private history.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"is_anonymous":true}',true);
do $$ begin
 if exists(select 1 from public.zagadaj_messages) or exists(select 1 from public.zagadaj_conversations) then raise exception 'Anonymous history leak'; end if;
end $$;
select set_config('request.jwt.claims','{"is_anonymous":false}',true);
-- Muting suppresses the navigation badge, not message history.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
 if public.zagadaj_unread_count()<>19 then raise exception 'Unread before mute mismatch'; end if;
end $$;
select public.zagadaj_set_mute(current_setting('test.chat')::uuid,true);
do $$ begin
 if public.zagadaj_unread_count()<>0 then raise exception 'Muted badge mismatch'; end if;
 if (select count(*) from public.zagadaj_messages)<>20 then raise exception 'Mute hid history'; end if;
end $$;
select public.zagadaj_set_mute(current_setting('test.chat')::uuid,false);
do $$ begin if public.zagadaj_unread_count()<>19 then raise exception 'Unmute mismatch'; end if; end $$;
-- Report quota: ten distinct messages per hour.
do $$ declare m bigint; n integer:=0; begin
 for m in select id from public.zagadaj_messages order by id limit 11 loop
 n:=n+1;
 if n<=10 then perform public.zagadaj_report(m,'spam');
 else
 begin
 perform public.zagadaj_report(m,'spam');
 exception when others then
 if sqlerrm not ilike '%limit%' then raise; end if;
 return;
 end;
 raise exception 'Report quota bypass';
 end if;
 end loop;
 raise exception 'Insufficient report fixtures';
end $$;
-- Fresh users for hourly conversation quota.
reset role;
insert into auth.users(id) select ('10000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid from generate_series(1,31) i;
insert into public.player_profiles(user_id,display_name) select id,'Quota fixture' from auth.users where id::text like '10000000-%';
insert into public.zagadaj_settings(user_id,contact_mode) select id,'everyone' from auth.users where id::text like '10000000-%';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
do $$ declare target uuid; begin
 for i in 1..30 loop
 target:=('10000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid;
 perform public.zagadaj_open(target);
 end loop;
 begin
 perform public.zagadaj_open('10000000-0000-0000-0000-000000000031');
 exception when others then
 if sqlerrm not ilike '%limit%' then raise; end if;
 return;
 end;
 raise exception 'Conversation quota bypass';
end $$;
-- Friends-only contact: pending requests are not sufficient.
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select public.zagadaj_set_privacy('friends');
select public.zagraj_set_friend_discovery(true);
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
select public.zagraj_friend_action('10000000-0000-0000-0000-000000000001','request');
do $$ begin
 begin
 perform public.zagadaj_open('10000000-0000-0000-0000-000000000001');
 exception when others then return;
 end;
 raise exception 'Pending friendship bypassed privacy';
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);
select public.zagraj_friend_action('10000000-0000-0000-0000-000000000002','accept');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',true);
select set_config('test.friendchat',public.zagadaj_open('10000000-0000-0000-0000-000000000001')::text,true);
select public.zagadaj_send(current_setting('test.friendchat')::uuid,'Accepted friend');
select public.zagraj_friend_action('10000000-0000-0000-0000-000000000001','remove');
do $$ begin
 begin
 perform public.zagadaj_send(current_setting('test.friendchat')::uuid,'Former friend');
 exception when others then return;
 end;
 raise exception 'Former friendship bypassed privacy';
end $$;
rollback;
