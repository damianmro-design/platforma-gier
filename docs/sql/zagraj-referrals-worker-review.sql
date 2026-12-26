-- REVIEW ONLY. Requires qualification and reward RPCs.
begin;
alter table public.zagraj_referrals add column reward_attempts integer not null default 0 check(reward_attempts>=0), add column reward_retry_at timestamptz, add column reward_last_error text check(char_length(reward_last_error)<=80);
create or replace function public.zagraj_process_referral_batch(p_limit integer default 25)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r record; v_result text; v_done integer:=0; v_failed integer:=0; p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.capture_enabled or not p.rewards_enabled then return jsonb_build_object('enabled',false); end if;
 -- Serialize batch workers; individual reward RPCs retain their own locks.
 if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_batch',0)) then return jsonb_build_object('busy',true); end if;
 for r in select f.id,f.referred_id from public.zagraj_referrals f join auth.users u on u.id=f.referred_id join auth.users a on a.id=f.referrer_id
 where f.status in ('pending','qualified') and f.reward_attempts<8 and (f.reward_retry_at is null or f.reward_retry_at<=now()) and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
 and a.email_confirmed_at is not null and not coalesce(a.is_anonymous,false)
 order by f.created_at,f.id limit greatest(1,least(coalesce(p_limit,25),100))
 loop
 begin
 v_result:=public.zagraj_process_referral(r.referred_id);
 if v_result in ('key','tokens','already_rewarded','rejected_same_mailbox') then v_done:=v_done+1; else v_failed:=v_failed+1; end if;
 exception when others then v_result:='error_'||sqlstate; v_failed:=v_failed+1;
 end;
 if v_result not in ('key','tokens','already_rewarded','rejected_same_mailbox') then
 update public.zagraj_referrals set reward_attempts=reward_attempts+1,reward_last_error=left(v_result,80),reward_retry_at=now()+make_interval(mins=>least(1440,5*(1<<least(reward_attempts,8)))) where id=r.id;
 end if;
 end loop;
 return jsonb_build_object('enabled',true,'processed',v_done,'failed',v_failed,'manual_review',(select count(*) from public.zagraj_referrals where status in ('pending','qualified') and reward_attempts>=8));
end;
$$;
revoke all on function public.zagraj_process_referral_batch(integer) from public,anon,authenticated;
grant execute on function public.zagraj_process_referral_batch(integer) to service_role;
-- After eight failures, retain referral for manual review; never silently reject.
-- Before scheduling: test contention, retry timing and alert on failures.
commit;
-- SECURITY DEFINER: in Supabase service_role has no SELECT on auth.users. EXECUTE stays service_role only.
