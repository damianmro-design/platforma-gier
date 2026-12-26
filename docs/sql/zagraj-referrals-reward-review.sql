-- REVIEW ONLY. Requires referral schema and existing token ledger.
-- Trusted server must independently verify confirmed registration and mark referral qualified; policy pending approval.
begin;
create or replace function public.zagraj_reward_referral(p_referral uuid)
returns text language plpgsql security definer set search_path='' as $$
declare r public.zagraj_referrals%rowtype; p public.zagraj_game_access_policy%rowtype; v_remaining bigint; v_keys bigint;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.rewards_enabled then return 'disabled'; end if;
 -- Wspólna kolejność: policy -> reward batch -> referral row -> keys/tokens. Jedna transakcja może rozliczać wiele poleceń.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_batch',0));
 select * into r from public.zagraj_referrals where id=p_referral for update;
 if not found then return 'missing'; end if;
 if r.status='rewarded' then return 'already_rewarded'; end if;
 if r.status<>'qualified' then return 'not_qualified'; end if;
 if not exists(select 1 from auth.users where id=r.referred_id and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'not_confirmed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_keys:'||r.referrer_id::text,0));
 -- Conservative initial policy: only published and visible catalog rows.
 -- Review actual availability semantics before enabling.
 select count(*) into v_remaining from public.zagraj_catalog_games g
 where public.zagraj_referral_game_eligible(g.published)
 and not(g.slug=any(p.open_slugs))
 and not exists(select 1 from public.zagraj_game_entitlements e where e.user_id=r.referrer_id and e.game_slug=g.slug);
 -- Wolne miejsca na gry startowe wystarczą na część katalogu, więc Klucze liczymy tylko na resztę.
 v_remaining:=greatest(0,v_remaining-public.zagraj_starters_free(r.referrer_id));
 select coalesce(sum(amount),0) into v_keys from public.zagraj_referral_key_ledger where user_id=r.referrer_id;
 if v_keys < 0 then raise exception 'Invalid key balance'; end if;
 if v_remaining > v_keys then
 insert into public.zagraj_referral_key_ledger(user_id,source_key,amount) values(r.referrer_id,'referral:'||r.id::text,1);
 else
 if p.overflow_tokens<=0 then return 'overflow_not_configured'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_tokens:'||r.referrer_id::text,0));
 insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,label)
 values(r.referrer_id,'bonus','referral:'||r.id::text,p.overflow_tokens,'Nagroda za polecenie');
 end if;
 update public.zagraj_referrals set status='rewarded',rewarded_at=now() where id=r.id;
 return case when v_remaining>v_keys then 'key' else 'tokens' end;
end;
$$;
revoke all on function public.zagraj_reward_referral(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_reward_referral(uuid) to service_role;
-- Review existing token ledger constraints, lock convention and grants.
-- All future entitlement writers must share the key lock.
-- Qualification, catalog eligibility, legacy access and overflow policy not yet finalized.
commit;
-- SECURITY DEFINER: in Supabase service_role has no SELECT on auth.users. EXECUTE stays service_role only.
