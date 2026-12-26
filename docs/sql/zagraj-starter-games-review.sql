-- REVIEW ONLY. Requires referral schema. 3 dowolne gry wybierane przez gracza po założeniu konta.
begin;
create function public.zagraj_starters_free(p_user uuid)
returns integer language sql stable security definer set search_path='' as $$
 -- Dotychczasowi gracze (legacy) mają cały dzisiejszy katalog, więc nowe gry otwierają Kluczami.
 select case when exists(select 1 from public.zagraj_game_entitlements where user_id=p_user and source='legacy') then 0
 else greatest(0,p.starter_slots-(select count(*) from public.zagraj_game_entitlements where user_id=p_user and source='starter'))::integer end
 from public.zagraj_game_access_policy p where p.singleton;
$$;
create function public.zagraj_claim_starter_game(p_user uuid,p_slug text)
returns text language plpgsql security definer set search_path='' as $$
declare p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not (p.rewards_enabled or p.hosting_gate_enabled) then return 'disabled'; end if;
 if not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'ineligible'; end if;
 -- Ta sama blokada co przy Kluczach: wszystkie zapisy uprawnień jednego gracza idą po kolei.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_keys:'||p_user::text,0));
 if p_slug=any(p.open_slugs) or exists(select 1 from public.zagraj_game_entitlements where user_id=p_user and game_slug=p_slug) then return 'already_owned'; end if;
 if not exists(select 1 from public.zagraj_catalog_games where slug=p_slug and public.zagraj_referral_game_eligible(published)) then return 'unavailable'; end if;
 if public.zagraj_starters_free(p_user)<1 then return 'no_starters_left'; end if;
 insert into public.zagraj_game_entitlements(user_id,game_slug,source) values(p_user,p_slug,'starter');
 return 'unlocked';
end;
$$;
revoke all on function public.zagraj_starters_free(uuid) from public,anon,authenticated;
revoke all on function public.zagraj_claim_starter_game(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_starters_free(uuid),public.zagraj_claim_starter_game(uuid,text) to service_role;
commit;
-- Wybór jest trwały. Caller must derive p_user from a verified session.
