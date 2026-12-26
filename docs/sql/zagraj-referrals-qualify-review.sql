-- REVIEW ONLY. Requires referral schema and reward function.
-- Proposed qualification: confirmed registration, no game completion requirement.
begin;
create or replace function public.zagraj_process_referral(p_referred uuid)
returns text language plpgsql security definer set search_path='' as $$
declare r public.zagraj_referrals%rowtype; p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.capture_enabled or not p.rewards_enabled then return 'disabled'; end if;
 select * into r from public.zagraj_referrals where referred_id=p_referred for update;
 if not found then return 'missing'; end if;
 if r.status='rewarded' then return 'already_rewarded'; end if;
 if r.status='rejected' then return 'rejected'; end if;
 if not exists(select 1 from auth.users where id=p_referred and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'not_confirmed'; end if;
 if not exists(select 1 from auth.users where id=r.referrer_id and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'referrer_ineligible'; end if;
 if r.status='pending' then
 update public.zagraj_referrals set status='qualified',qualified_at=now() where id=r.id;
 end if;
 return public.zagraj_reward_referral(r.id);
end;
$$;
revoke all on function public.zagraj_process_referral(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_process_referral(uuid) to service_role;
-- Call from a trusted server worker after confirmation; retry pending/qualified
-- rows with bounded batches and backoff. Do not attach reward writes to auth
-- confirmation triggers: a reward error must not prevent account confirmation.
-- Update prior reward file's completion comment to match approved policy.
-- Verify privileges, lock ordering, concurrent retries and fraud review before rollout.
commit;
-- SECURITY DEFINER: in Supabase service_role has no SELECT on auth.users. EXECUTE stays service_role only.
