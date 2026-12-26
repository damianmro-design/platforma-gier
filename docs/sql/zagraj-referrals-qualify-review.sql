-- REVIEW ONLY. Requires referral schema and reward function.
-- Proposed qualification: confirmed registration, no game completion requirement.
begin;
-- Ta sama skrzynka: wielkość liter, dopisek po "+" i kropki w Gmailu.
create function public.zagraj_mailbox(p_email text)
returns text language sql immutable security invoker set search_path='' as $$
 select case when split_part(lower(p_email),'@',2) in ('gmail.com','googlemail.com')
  then replace(split_part(split_part(lower(p_email),'@',1),'+',1),'.','')||'@gmail.com'
  else split_part(split_part(lower(p_email),'@',1),'+',1)||'@'||split_part(lower(p_email),'@',2) end;
$$;
revoke all on function public.zagraj_mailbox(text) from public,anon,authenticated;
grant execute on function public.zagraj_mailbox(text) to service_role;
create or replace function public.zagraj_process_referral(p_referred uuid)
returns text language plpgsql security definer set search_path='' as $$
declare r public.zagraj_referrals%rowtype; p public.zagraj_game_access_policy%rowtype; v_mailbox text;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.capture_enabled or not p.rewards_enabled then return 'disabled'; end if;
 -- Wspólna kolejność: policy -> reward batch -> referral row -> keys/tokens. Jedna transakcja może rozliczać wiele poleceń.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_batch',0));
 select * into r from public.zagraj_referrals where referred_id=p_referred for update;
 if not found then return 'missing'; end if;
 if r.status='rewarded' then return 'already_rewarded'; end if;
 if r.status='rejected' then return 'rejected'; end if;
 if not exists(select 1 from auth.users where id=p_referred and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'not_confirmed'; end if;
 if not exists(select 1 from auth.users where id=r.referrer_id and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'referrer_ineligible'; end if;
 -- Wszystkie ścieżki rozliczania mają wspólną blokadę, także dla tej samej skrzynki.
 -- Nie zapisujemy adresu ani jego skrótu.
 select public.zagraj_mailbox(email) into v_mailbox from auth.users where id=p_referred;
 -- Gdy dwa aliasy potwierdzono przed uruchomieniem workera, uprawnienie do nagrody
 -- zachowuje pierwsze potwierdzone konto (remisy: czas utworzenia i id).
 -- Konto polecającego oraz skrzynka już nagrodzona zawsze wykluczają nową nagrodę.
 if exists(select 1 from auth.users n join auth.users o on o.id<>n.id and o.email_confirmed_at is not null
  and not coalesce(o.is_anonymous,false) and public.zagraj_mailbox(o.email)=v_mailbox
  where n.id=p_referred and (
   o.id=r.referrer_id
   or (o.email_confirmed_at,o.created_at,o.id)<(n.email_confirmed_at,n.created_at,n.id)
   or exists(select 1 from public.zagraj_referrals f where f.referred_id=o.id and f.status='rewarded')
  )) then
  update public.zagraj_referrals set status='rejected',reward_last_error='same_mailbox' where id=r.id;
  return 'rejected_same_mailbox';
 end if;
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
