-- REVIEW ONLY. No execution on production. Requires referral schema.
-- Decyzja właściciela z 26.12.2026: każde konto założone przed dniem startu zachowuje
-- wszystkie gry z katalogu w dniu startu. Niepotwierdzone konto skorzysta po potwierdzeniu e-maila.
begin;
create or replace function public.zagraj_backfill_legacy_access(p_cutoff timestamptz,p_slugs text[],p_apply boolean default false)
returns bigint language plpgsql security definer set search_path='' as $$
declare v_count bigint; v_user uuid; p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton for update;
 if not found or p.hosting_gate_enabled or p.rewards_enabled then raise exception 'Backfill requires disabled gate and rewards'; end if;
 if p_cutoff is null or p_cutoff>now() or coalesce(cardinality(p_slugs),0)=0 then raise exception 'Explicit historical cutoff and catalog required'; end if;
 if exists(select 1 from unnest(p_slugs) s(slug) where s.slug is null or not exists(select 1 from public.zagraj_catalog_games g where g.slug=s.slug and public.zagraj_referral_game_eligible(g.published))) then raise exception 'Invalid catalog selection'; end if;
 if not p_apply then
 select count(*) into v_count from auth.users u cross join (select distinct unnest(p_slugs) as slug) s
 where u.created_at<p_cutoff and not coalesce(u.is_anonymous,false)
 and not exists(select 1 from public.zagraj_game_entitlements e where e.user_id=u.id and e.game_slug=s.slug);
 return v_count;
 end if;
 v_count:=0;
 for v_user in select id from auth.users where created_at<p_cutoff and not coalesce(is_anonymous,false) order by id loop
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_keys:'||v_user::text,0));
 insert into public.zagraj_game_entitlements(user_id,game_slug,source)
 select v_user,s.slug,'legacy' from (select distinct unnest(p_slugs) as slug) s
 on conflict do nothing;
 declare n bigint; begin get diagnostics n=row_count; v_count:=v_count+n; end;
 end loop;
 return v_count;
end;
$$;
revoke all on function public.zagraj_backfill_legacy_access(timestamptz,text[],boolean) from public,anon,authenticated;
grant execute on function public.zagraj_backfill_legacy_access(timestamptz,text[],boolean) to service_role;
-- W dniu startu, najpierw bez trzeciego argumentu (samo liczenie), potem z true:
-- select public.zagraj_backfill_legacy_access(now(),
--  (select array_agg(slug) from public.zagraj_catalog_games where public.zagraj_referral_game_eligible(published)));
-- Wycofanie: delete from public.zagraj_game_entitlements where source='legacy';
commit;
-- SECURITY DEFINER: in Supabase service_role has no SELECT on auth.users. EXECUTE stays service_role only.
