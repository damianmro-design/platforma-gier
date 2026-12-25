-- REVIEW ONLY. No XP or token grants from this read model.
begin;
create table public.zagraj_referral_milestones(
 threshold integer primary key check(threshold>0),
 title text not null,
 enabled boolean not null default false
);
insert into public.zagraj_referral_milestones(threshold,title) values
 (1,'Dobry znajomy'),(5,'Dusza towarzystwa'),(10,'Imprezowicz'),(25,'Król imprezy'),(50,'Ambasador'),(100,'Legenda zaGRAj');
alter table public.zagraj_referral_milestones enable row level security;
revoke all on public.zagraj_referral_milestones from public,anon,authenticated;
grant select,insert,update,delete on public.zagraj_referral_milestones to service_role;
create function public.zagraj_my_referral_milestones(p_user uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('threshold',m.threshold,'title',m.title,'earned',c.n>=m.threshold,'progress',least(c.n,m.threshold)) order by m.threshold),'[]'::jsonb)
 from public.zagraj_referral_milestones m cross join (select count(*) n from public.zagraj_referrals where referrer_id=p_user and status='rewarded') c where m.enabled;
$$;
revoke all on function public.zagraj_my_referral_milestones(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_my_referral_milestones(uuid) to service_role;
-- Titles and thresholds provisional. Permanent badge awards, XP and token
-- milestones require separate idempotent accounting and owner approval.
commit;
