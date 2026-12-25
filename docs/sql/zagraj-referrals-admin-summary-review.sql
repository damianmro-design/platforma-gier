-- REVIEW ONLY. Server must verify administrator authorization before calling.
begin;
create function public.zagraj_referral_admin_summary()
returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object(
 'codes',(select count(*) from public.zagraj_referral_codes),
 'referrals',(select jsonb_build_object('total',count(*),'pending',count(*) filter(where status='pending'),'qualified',count(*) filter(where status='qualified'),'rewarded',count(*) filter(where status='rewarded'),'rejected',count(*) filter(where status='rejected')) from public.zagraj_referrals),
 'keys_issued',(select coalesce(sum(amount),0) from public.zagraj_referral_key_ledger where amount>0),
 'keys_spent',(select coalesce(-sum(amount),0) from public.zagraj_referral_key_ledger where amount<0),
 'tokens_issued',(select coalesce(sum(amount),0) from public.zagraj_token_ledger where kind='bonus' and source_key like 'referral:%'),
 'games_unlocked',(select count(*) from public.zagraj_game_entitlements where source='referral'));
$$;
revoke all on function public.zagraj_referral_admin_summary() from public,anon,authenticated;
grant execute on function public.zagraj_referral_admin_summary() to service_role;
-- Verify token source convention against reward RPC. No user PII or mutations.
commit;
