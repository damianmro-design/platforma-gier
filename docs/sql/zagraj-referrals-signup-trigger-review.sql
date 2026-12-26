-- REVIEW ONLY. Requires referral schema. Do not execute on production.
-- Attribution occurs only on actual INSERT into auth.users, not login.
-- Signup metadata is an untrusted referral candidate, not proof of eligibility.
begin;
create or replace function public.zagraj_capture_signup_referral()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_referrer uuid;
begin
 if coalesce(new.is_anonymous,false) then return new; end if;
 if not exists(select 1 from public.zagraj_game_access_policy where singleton and capture_enabled) then return new; end if;
 -- Do 3 kandydatów rozdzielonych kropką: wygrywa pierwszy istniejący kod, więc
 -- zmyślony lub wygasły kod nie blokuje późniejszego prawdziwego polecenia.
 select c.user_id into v_referrer
 from unnest((string_to_array(upper(left(coalesce(new.raw_user_meta_data->>'zagraj_referral_candidate',''),120)),'.'))[1:3]) with ordinality k(code,pos)
 join public.zagraj_referral_codes c on c.code=trim(k.code)
 join auth.users u on u.id=c.user_id
 where u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false) and u.id<>new.id
 order by k.pos limit 1;
 if v_referrer is null then return new; end if;
 insert into public.zagraj_referrals(referrer_id,referred_id)
 values(v_referrer,new.id) on conflict(referred_id) do nothing;
 return new;
exception when others then
 -- Błąd programu poleceń nie może zablokować założenia konta.
 raise warning 'zagraj referral capture failed: %',sqlstate;
 return new;
end;
$$;
revoke all on function public.zagraj_capture_signup_referral() from public,anon,authenticated;
create trigger zagraj_capture_signup_referral after insert on auth.users
 for each row execute function public.zagraj_capture_signup_referral();
-- Must test trigger owner privileges, existing auth triggers, signup rollback,
-- invalid metadata, duplicate signup, email confirmation and anonymous upgrade.
-- Metadata may be supplied by any signup client; only actual new account insert
-- creates attribution. No reward granted here. Cookie expiry is UX only.
-- This replaces the earlier timestamp-based attribution approach; do not expose
-- or install the earlier attribution RPC alongside this hook.
commit;
