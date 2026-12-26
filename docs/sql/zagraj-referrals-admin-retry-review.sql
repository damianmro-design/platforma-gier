-- REVIEW ONLY. Requires worker columns and the existing admin tables.
begin;
-- Wywoływane tokenem właściciela, tak jak pozostałe krytyczne akcje panelu.
create function public.zagraj_referral_admin_retry(p_referral uuid,p_reason text)
returns text language plpgsql security definer set search_path='' as $$
declare r public.zagraj_referrals%rowtype; v_reason text:=trim(coalesce(p_reason,'')); v_result text;
begin
 if not exists(select 1 from public.zagraj_admin_members where user_id=auth.uid() and active and role='owner') then
  raise exception 'OWNER_REQUIRED' using errcode='42501'; end if;
 if coalesce(auth.jwt()->>'aal','aal1')<>'aal2' then raise exception 'MFA_REQUIRED' using errcode='42501'; end if;
 if char_length(v_reason) not between 5 and 300 then raise exception 'REASON_REQUIRED' using errcode='22023'; end if;
 perform 1 from public.zagraj_game_access_policy where singleton for share;
 -- Wspólna kolejność: policy -> reward batch -> referral row -> keys/tokens. Jedna transakcja może rozliczać wiele poleceń.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_batch',0));
 select * into r from public.zagraj_referrals where id=p_referral for update;
 if not found then return 'missing'; end if;
 if r.status not in ('pending','qualified') then return 'already_closed'; end if;
 begin
  v_result:=public.zagraj_process_referral(r.referred_id);
 exception when others then v_result:='error_'||sqlstate;
 end;
 -- Nieudane ponowienie zostaje na liście z aktualnym powodem; licznik prób się nie zmienia.
 if v_result not in ('key','tokens','already_rewarded','rejected_same_mailbox') then
  update public.zagraj_referrals set reward_last_error=left(v_result,80) where id=r.id;
 end if;
 insert into public.zagraj_admin_audit(actor_id,action,target_type,target_id,before_state,after_state)
 values(auth.uid(),'referral.retry','referral',r.id::text,
  jsonb_build_object('status',r.status,'attempts',r.reward_attempts,'lastError',r.reward_last_error),
  jsonb_build_object('result',v_result,'reason',v_reason));
 return v_result;
end;
$$;
revoke all on function public.zagraj_referral_admin_retry(uuid,text) from public,anon;
grant execute on function public.zagraj_referral_admin_retry(uuid,text) to authenticated;
commit;
