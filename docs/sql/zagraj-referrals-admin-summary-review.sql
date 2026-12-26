-- REVIEW ONLY. Server must verify owner authorization before calling. Requires worker columns.
begin;
create function public.zagraj_referral_admin_summary()
returns jsonb language sql stable security definer set search_path='' as $$
 with recent as (
  select referrer_id,count(*) as n from public.zagraj_referrals
  where created_at>=now()-interval '24 hours' group by referrer_id
 )
 select jsonb_build_object(
 'monitoring',jsonb_build_object(
  'referrals_24h',(select coalesce(sum(n),0) from recent),
  'active_referrers_24h',(select count(*) from recent),
  'max_per_referrer_24h',(select coalesce(max(n),0) from recent),
  'rewarded_24h',(select count(*) from public.zagraj_referrals where status='rewarded' and rewarded_at>=now()-interval '24 hours'),
  'same_mailbox_rejected',(select count(*) from public.zagraj_referrals where status='rejected' and reward_last_error='same_mailbox'),
  'confirmed_waiting_over_1h',(select count(*) from public.zagraj_referrals r join auth.users u on u.id=r.referred_id
   where r.status in ('pending','qualified') and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
   and greatest(r.created_at,u.email_confirmed_at)<now()-interval '1 hour')
 ),
 'codes',(select count(*) from public.zagraj_referral_codes),
 'referrals',(select jsonb_build_object('total',count(*),'pending',count(*) filter(where status='pending'),'qualified',count(*) filter(where status='qualified'),'rewarded',count(*) filter(where status='rewarded'),'rejected',count(*) filter(where status='rejected')) from public.zagraj_referrals),
 'keys_issued',(select coalesce(sum(amount),0) from public.zagraj_referral_key_ledger where amount>0),
 'keys_spent',(select coalesce(-sum(amount),0) from public.zagraj_referral_key_ledger where amount<0),
 'tokens_issued',(select coalesce(sum(amount),0) from public.zagraj_token_ledger where kind='bonus' and source_key like 'referral:%'),
 'games_unlocked',(select count(*) from public.zagraj_game_entitlements where source='referral'),
 'starters_chosen',(select count(*) from public.zagraj_game_entitlements where source='starter'),
 'awaiting_email',(select count(*) from public.zagraj_referrals r join auth.users u on u.id=r.referred_id where r.status='pending' and u.email_confirmed_at is null),
 'retrying',(select count(*) from public.zagraj_referrals where status in ('pending','qualified') and reward_attempts between 1 and 7),
 'manual_review',(select count(*) from public.zagraj_referrals where status in ('pending','qualified') and reward_attempts>=8),
 'policy',(select jsonb_build_object('capture_enabled',capture_enabled,'rewards_enabled',rewards_enabled,'hosting_gate_enabled',hosting_gate_enabled,'guest_plays',guest_plays,'starter_slots',starter_slots,'open_slugs',open_slugs,'overflow_tokens',overflow_tokens) from public.zagraj_game_access_policy where singleton),
 'issues',(select coalesce(jsonb_agg(to_jsonb(i) order by i.attempts desc,i.created_at),'[]'::jsonb) from (
  select id,status,created_at,reward_attempts as attempts,reward_retry_at as retry_at,reward_last_error as last_error
  from public.zagraj_referrals where status in ('pending','qualified') and reward_attempts>0
  order by reward_attempts desc,created_at,id limit 50) i));
$$;
revoke all on function public.zagraj_referral_admin_summary() from public,anon,authenticated;
grant execute on function public.zagraj_referral_admin_summary() to service_role;
commit;
-- Read only. Issue rows carry the referral id only: no emails, names or account ids.
-- SECURITY DEFINER because service_role cannot read auth.users in Supabase.
