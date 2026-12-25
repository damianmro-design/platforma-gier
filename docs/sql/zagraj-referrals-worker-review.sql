-- REVIEW ONLY. Requires qualification and reward RPCs.
begin;
create or replace function public.zagraj_process_referral_batch(p_limit integer default 25)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r record; v_result text; v_done integer:=0; v_failed integer:=0; p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.capture_enabled or not p.rewards_enabled then return jsonb_build_object('enabled',false); end if;
 -- Serialize batch workers; individual reward RPCs retain their own locks.
 if not pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_batch',0)) then return jsonb_build_object('busy',true); end if;
 for r in select f.referred_id from public.zagraj_referrals f join auth.users u on u.id=f.referred_id join auth.users a on a.id=f.referrer_id
 where f.status in ('pending','qualified') and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
 and a.email_confirmed_at is not null and not coalesce(a.is_anonymous,false)
 order by f.created_at,f.id limit greatest(1,least(coalesce(p_limit,25),100))
 loop
 begin
 v_result:=public.zagraj_process_referral(r.referred_id);
 if v_result='rewarded' or v_result='already_rewarded' then v_done:=v_done+1; else v_failed:=v_failed+1; end if;
 exception when others then v_failed:=v_failed+1;
 end;
 end loop;
 return jsonb_build_object('enabled',true,'processed',v_done,'failed',v_failed);
end;
$$;
revoke all on function public.zagraj_process_referral_batch(integer) from public,anon,authenticated;
grant execute on function public.zagraj_process_referral_batch(integer) to service_role;
-- Before scheduling: verify exact reward return values, add persistent retry
-- backoff/dead-letter handling, test contention and alert on failures.
commit;
