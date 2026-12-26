-- REVIEW ONLY. Requires referral schema. Never apply to production without approval.
begin;
create or replace function public.zagraj_redeem_game_key(p_user uuid,p_slug text)
returns text language plpgsql security definer set search_path='' as $$
declare p public.zagraj_game_access_policy%rowtype; v_balance bigint;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.rewards_enabled then return 'disabled'; end if;
 if not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'ineligible'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_keys:'||p_user::text,0));
 if p_slug=any(p.open_slugs) or exists(select 1 from public.zagraj_game_entitlements where user_id=p_user and game_slug=p_slug) then return 'already_owned'; end if;
 if not exists(select 1 from public.zagraj_catalog_games where slug=p_slug and public.zagraj_referral_game_eligible(published)) then return 'unavailable'; end if;
 -- Nie zużywaj Klucza, dopóki gracz ma wolne miejsce na darmową grę.
 if public.zagraj_starters_free(p_user)>0 then return 'starter_available'; end if;
 select coalesce(sum(amount),0) into v_balance from public.zagraj_referral_key_ledger where user_id=p_user;
 if v_balance<1 then return 'insufficient_keys'; end if;
 insert into public.zagraj_game_entitlements(user_id,game_slug,source) values(p_user,p_slug,'referral') on conflict do nothing;
 if not found then return 'already_owned'; end if;
 insert into public.zagraj_referral_key_ledger(user_id,source_key,amount) values(p_user,'redeem:'||p_slug,-1);
 return 'unlocked';
end;
$$;
revoke all on function public.zagraj_redeem_game_key(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_redeem_game_key(uuid,text) to service_role;
-- Caller must derive p_user from verified session. All entitlement writers must
-- share the same per-user lock. Catalog eligibility and legacy access must be
-- finalized before enabling rewards. No entitlement revocation/re-redemption yet.
commit;
-- SECURITY DEFINER: in Supabase service_role has no SELECT on auth.users. EXECUTE stays service_role only.
