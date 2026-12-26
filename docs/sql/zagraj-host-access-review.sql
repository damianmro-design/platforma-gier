-- REVIEW ONLY. Requires referral schema in central auth database.
begin;
create or replace function public.zagraj_check_host_access(p_user uuid,p_slug text)
returns text language plpgsql security definer set search_path='' as $$
declare p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton;
 if not found then return 'configuration_error'; end if;
 -- Osobny wynik, żeby aplikacja i panel widziały rozjazd flag zamiast cichego 'allowed'.
 if not p.hosting_gate_enabled then return 'gate_disabled'; end if;
 if not exists(select 1 from public.zagraj_catalog_games where slug=p_slug and public.zagraj_referral_game_eligible(published)) then return 'unavailable'; end if;
 if p_slug=any(p.open_slugs) then return 'allowed'; end if;
 -- login_required: wywołujący stosuje limit rozgrywek gościa.
 if p_user is null or not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'login_required'; end if;
 if exists(select 1 from public.zagraj_game_entitlements where user_id=p_user and game_slug=p_slug) then return 'allowed'; end if;
 if public.zagraj_starters_free(p_user)>0 then return 'starter_available'; end if;
 return 'locked';
end;
$$;
revoke all on function public.zagraj_check_host_access(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_check_host_access(uuid,text) to service_role;
create function public.zagraj_host_access(p_user uuid,p_slug text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('access',public.zagraj_check_host_access(p_user,p_slug),
 'guest_plays',(select guest_plays from public.zagraj_game_access_policy where singleton),
 'starters_free',coalesce(public.zagraj_starters_free(p_user),0));
$$;
revoke all on function public.zagraj_host_access(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_host_access(uuid,text) to service_role;
-- Integrate with lib/platform-room-create.ts only after verified server identity
-- and server-only room creation rollout. External engines require their own gates.
-- Never use for join/recovery. Fail closed on RPC failure when gate is enabled.
-- Legacy entitlements must be backfilled before activation. Catalog eligibility
-- must be aligned with actual public availability. Verify service_role grants.
commit;
-- SECURITY DEFINER: in Supabase service_role has no SELECT on auth.users. EXECUTE stays service_role only.
