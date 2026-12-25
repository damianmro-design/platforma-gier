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
rollback;
