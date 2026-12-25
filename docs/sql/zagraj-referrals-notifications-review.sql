-- REVIEW ONLY. Derive notifications from committed reward ledgers.
begin;
create table public.zagraj_referral_notification_reads(
 user_id uuid not null references auth.users(id) on delete cascade,
 referral_id uuid not null references public.zagraj_referrals(id) on delete cascade,
 read_at timestamptz not null default now(),
 primary key(user_id,referral_id)
);
alter table public.zagraj_referral_notification_reads enable row level security;
revoke all on public.zagraj_referral_notification_reads from public,anon,authenticated;
grant select,insert,delete on public.zagraj_referral_notification_reads to service_role;
create function public.zagraj_referral_notifications(p_user uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(n) order by n.rewarded_at desc),'[]'::jsonb) from (
 select r.id,r.rewarded_at,case when k.amount=1 then 'key' else 'tokens' end as reward_type,coalesce(k.amount,t.amount) as amount
 from public.zagraj_referrals r
 left join public.zagraj_referral_key_ledger k on k.user_id=r.referrer_id and k.source_key='referral:'||r.id::text and k.amount=1
 left join public.zagraj_token_ledger t on t.user_id=r.referrer_id and t.source_key='referral:'||r.id::text and t.kind='bonus'
 where r.referrer_id=p_user and r.status='rewarded' and (k.amount is not null or t.amount is not null)
 and not exists(select 1 from public.zagraj_referral_notification_reads x where x.user_id=p_user and x.referral_id=r.id)
 order by r.rewarded_at desc,r.id limit 50
 ) n;
$$;
create function public.zagraj_read_referral_notification(p_user uuid,p_referral uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.zagraj_referrals where id=p_referral and referrer_id=p_user and status='rewarded') then return false; end if;
 insert into public.zagraj_referral_notification_reads(user_id,referral_id) values(p_user,p_referral) on conflict do nothing;
 return true;
end;
$$;
revoke all on function public.zagraj_referral_notifications(uuid),public.zagraj_read_referral_notification(uuid,uuid) from public,anon,authenticated;
grant execute on function public.zagraj_referral_notifications(uuid),public.zagraj_read_referral_notification(uuid,uuid) to service_role;
-- Verified server identity required; no email or push delivery.
commit;
