-- REVIEW ONLY. Requires zagraj-referrals-schema-review.sql.
begin;
create or replace function public.zagraj_get_or_create_referral_code(p_user uuid)
returns text language plpgsql security definer set search_path='' as $$
declare v_code text; v_attempt integer;
begin
 if not exists(select 1 from auth.users where id=p_user and not coalesce(is_anonymous,false) and email_confirmed_at is not null) then
  raise exception 'Eligible account required';
 end if;
 if not exists(select 1 from public.zagraj_game_access_policy where singleton and capture_enabled) then
  raise exception 'Referral capture disabled';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_code:'||p_user::text,0));
 select code into v_code from public.zagraj_referral_codes where user_id=p_user;
 if found then return v_code; end if;
 for v_attempt in 1..8 loop
  v_code := upper(replace(gen_random_uuid()::text,'-',''));
  insert into public.zagraj_referral_codes(user_id,code) values(p_user,v_code)
   on conflict do nothing;
  if found then return v_code; end if;
  select code into v_code from public.zagraj_referral_codes where user_id=p_user;
  if found then return v_code; end if;
 end loop;
 raise exception 'Could not allocate referral code';
end;
$$;
revoke all on function public.zagraj_get_or_create_referral_code(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_get_or_create_referral_code(uuid) to service_role;
-- Caller must derive p_user from a verified server-side session.
-- Attribution intentionally deferred: requires trusted signup evidence, not a
-- client-supplied user id, timestamp, or editable user metadata.
commit;
-- SECURITY DEFINER: in Supabase service_role has no SELECT on auth.users. EXECUTE stays service_role only.
