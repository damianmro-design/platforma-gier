-- REVIEW ONLY. Requires referral schema and code generator.
begin;
create or replace function public.zagraj_referral_dashboard(p_user uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.zagraj_game_access_policy%rowtype; v_code text;
begin
 select * into p from public.zagraj_game_access_policy where singleton;
 if not found or not p.capture_enabled then return jsonb_build_object('enabled',false); end if;
 v_code:=public.zagraj_get_or_create_referral_code(p_user);
 return jsonb_build_object('enabled',true,'code',v_code,
 'starter_slots',p.starter_slots,'starters_free',public.zagraj_starters_free(p_user),
 'keys',(select coalesce(sum(amount),0) from public.zagraj_referral_key_ledger where user_id=p_user),
 'counts',(select jsonb_build_object('total',count(*),'rewarded',count(*) filter(where status='rewarded'),'pending',count(*) filter(where status in ('pending','qualified')),'rejected',count(*) filter(where status='rejected')) from public.zagraj_referrals where referrer_id=p_user),
 'games',(select coalesce(jsonb_agg(jsonb_build_object('slug',g.slug,'title',coalesce(g.published->>'title',g.slug),'href',g.published->>'href','owned',g.slug=any(p.open_slugs) or exists(select 1 from public.zagraj_game_entitlements e where e.user_id=p_user and e.game_slug=g.slug)) order by g.slug),'[]'::jsonb) from public.zagraj_catalog_games g where public.zagraj_referral_game_eligible(g.published)),
 'history',(select coalesce(jsonb_agg(to_jsonb(h) order by h.created_at desc),'[]'::jsonb) from (select status,created_at,rewarded_at from public.zagraj_referrals where referrer_id=p_user order by created_at desc,id limit 50) h));
end;
$$;
revoke all on function public.zagraj_referral_dashboard(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_referral_dashboard(uuid) to service_role;
-- Verified server session required. No referred account identifiers or emails.
-- Catalog eligibility and service_role privileges require isolated verification.
commit;
