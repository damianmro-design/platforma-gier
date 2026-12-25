-- REVIEW ONLY. Requires referral schema. Server-only signup integration.
-- Call exclusively after trusted fresh signup, never from login or client metadata.
begin;
create or replace function public.zagraj_attribute_referral(p_new_user uuid,p_code text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_referrer uuid; v_id uuid;
begin
 if not exists(select 1 from public.zagraj_game_access_policy where singleton and capture_enabled) then return null; end if;
 if not exists(select 1 from auth.users where id=p_new_user and not coalesce(is_anonymous,false) and created_at >= now()-interval '5 minutes') then return null; end if;
 select user_id into v_referrer from public.zagraj_referral_codes where code=p_code;
 if v_referrer is null or v_referrer=p_new_user then return null; end if;
 if not exists(select 1 from auth.users where id=v_referrer and not coalesce(is_anonymous,false) and email_confirmed_at is not null) then return null; end if;
 insert into public.zagraj_referrals(referrer_id,referred_id)
 values(v_referrer,p_new_user) on conflict(referred_id) do nothing returning id into v_id;
 return v_id;
end;
$$;
revoke all on function public.zagraj_attribute_referral(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_attribute_referral(uuid,text) to service_role;
-- Five-minute freshness is defense in depth, NOT proof of fresh signup.
-- Caller must establish genuine account creation, not merely a signUp response
-- (which may conceal an existing account). No public endpoint accepting user IDs.
-- Confirm auth schema grants for service_role on isolated DB before use.
-- Pending attribution is not a reward. Confirmation and completion checked later.
commit;
