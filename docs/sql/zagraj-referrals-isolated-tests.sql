-- Synthetic database only, after fixture and consolidated migration.
begin;
insert into auth.users(id,email_confirmed_at) values ('00000000-0000-0000-0000-000000000001',now());
update public.zagraj_game_access_policy set capture_enabled=true,rewards_enabled=true,starter_slugs=array['game-1','game-2','game-3'],overflow_tokens=100;
do $$
declare c text; result text; n bigint;
begin
 c:=public.zagraj_get_or_create_referral_code('00000000-0000-0000-0000-000000000001');
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values ('00000000-0000-0000-0000-000000000002',null,jsonb_build_object('zagraj_referral_candidate',c));
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000002');
 if result is distinct from 'not_confirmed' then raise exception 'Unconfirmed: %',result; end if;
 update auth.users set email_confirmed_at=now() where id='00000000-0000-0000-0000-000000000002';
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000002');
 if result is distinct from 'key' then raise exception 'First reward: %',result; end if;
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000002');
 if result is distinct from 'already_rewarded' then raise exception 'Duplicate: %',result; end if;
 result:=public.zagraj_redeem_game_key('00000000-0000-0000-0000-000000000001','game-4');
 if result is distinct from 'unlocked' then raise exception 'Redeem: %',result; end if;
 result:=public.zagraj_redeem_game_key('00000000-0000-0000-0000-000000000001','game-4');
 if result is distinct from 'already_owned' then raise exception 'Duplicate redeem: %',result; end if;
 select sum(amount) into n from public.zagraj_referral_key_ledger;
 if n is distinct from 0 then raise exception 'Balance: %',n; end if;
end $$;
do $$
declare c text; result text; n bigint;
begin
 c:=public.zagraj_get_or_create_referral_code('00000000-0000-0000-0000-000000000001');
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values ('00000000-0000-0000-0000-000000000003',now(),jsonb_build_object('zagraj_referral_candidate',c));
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000003');
 if result is distinct from 'key' then raise exception 'Second key: %',result; end if;
 result:=public.zagraj_redeem_game_key('00000000-0000-0000-0000-000000000001','game-5');
 if result is distinct from 'unlocked' then raise exception 'Final game: %',result; end if;
 insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values ('00000000-0000-0000-0000-000000000004',now(),jsonb_build_object('zagraj_referral_candidate',c));
 result:=public.zagraj_process_referral('00000000-0000-0000-0000-000000000004');
 if result is distinct from 'tokens' then raise exception 'Overflow: %',result; end if;
 perform public.zagraj_process_referral('00000000-0000-0000-0000-000000000004');
 select sum(amount) into n from public.zagraj_token_ledger where user_id='00000000-0000-0000-0000-000000000001';
 if n is distinct from 100 then raise exception 'Token balance: %',n; end if;
 if has_table_privilege('authenticated','public.zagraj_referral_key_ledger','INSERT') or has_table_privilege('anon','public.zagraj_game_entitlements','INSERT') or has_function_privilege('authenticated','public.zagraj_reward_referral(uuid)','EXECUTE') then raise exception 'Unexpected client write privilege'; end if;
end $$;
update public.zagraj_game_access_policy set hosting_gate_enabled=true;
set local role service_role;
do $$
begin
 if public.zagraj_check_host_access(null,'game-1') is distinct from 'login_required' then raise exception 'Anonymous hosting'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000002','game-1') is distinct from 'allowed' then raise exception 'Starter access'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000002','game-4') is distinct from 'locked' then raise exception 'Locked access'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000001','game-4') is distinct from 'allowed' then raise exception 'Entitlement access'; end if;
 if public.zagraj_check_host_access('00000000-0000-0000-0000-000000000001','missing') is distinct from 'unavailable' then raise exception 'Unknown game'; end if;
end $$;
reset role;
-- Worker and notification tests with synthetic accounts.
insert into auth.users(id,email_confirmed_at,raw_user_meta_data)
select '00000000-0000-0000-0000-000000000005',now(),jsonb_build_object('zagraj_referral_candidate',code)
from public.zagraj_referral_codes where user_id='00000000-0000-0000-0000-000000000001';
set local role service_role;
do $$
declare result jsonb; notices jsonb; notice_id uuid;
begin
 result:=public.zagraj_process_referral_batch(25);
 if (result->>'processed')::integer is distinct from 1 then raise exception 'Worker: %',result; end if;
 result:=public.zagraj_process_referral_batch(25);
 if (result->>'processed')::integer is distinct from 0 then raise exception 'Duplicate worker: %',result; end if;
 notices:=public.zagraj_referral_notifications('00000000-0000-0000-0000-000000000001');
 if jsonb_array_length(notices)<>4 then raise exception 'Notifications: %',notices; end if;
 notice_id:=(notices->0->>'id')::uuid;
 if public.zagraj_read_referral_notification('00000000-0000-0000-0000-000000000002',notice_id) then raise exception 'Cross-account read'; end if;
 if not public.zagraj_read_referral_notification('00000000-0000-0000-0000-000000000001',notice_id) then raise exception 'Own notification read'; end if;
 if jsonb_array_length(public.zagraj_referral_notifications('00000000-0000-0000-0000-000000000001'))<>3 then raise exception 'Unread count'; end if;
end $$;
reset role;
rollback;
