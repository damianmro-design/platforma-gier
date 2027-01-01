-- Tylko lokalna, pusta baza testowa. Uproszczone auth i prawdziwa księga żetonów.
\set ON_ERROR_STOP on
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role; end if;
end $$;
create schema auth;
create table auth.users(id uuid primary key, email_confirmed_at timestamptz, created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('is_anonymous',coalesce(nullif(current_setting('test.anon',true),''),'false')) $$;
grant usage on schema auth to anon, authenticated, service_role;
create function public.zagraj_require_player() returns uuid language plpgsql stable set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then raise exception 'AUTH_REQUIRED'; end if;
 return auth.uid();
end $$;
\ir zagraj-tokens.sql
\ir zagraj-polecenia.sql
\ir zagraj-polecenia.sql

create function pg_temp.u(n integer) returns uuid language sql immutable as $$ select ('00000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid $$;
create function pg_temp.login(n integer) returns void language sql as $$ select set_config('test.uid',pg_temp.u(n)::text,false) $$;
create function pg_temp.play(n integer, k text) returns void language sql as $$
  select public.zagraj_credit_tokens(pg_temp.u(n),jsonb_build_array(jsonb_build_object('key',k,'day','2026-12-01','won',false,'game','szyfr')),1,0) $$;
create function pg_temp.bonus(n integer) returns bigint language sql as $$ select coalesce(sum(amount),0) from public.zagraj_token_ledger where user_id=pg_temp.u(n) and kind='bonus' $$;
insert into auth.users select pg_temp.u(n),now(),now() from generate_series(1,20) n;
update auth.users set created_at=now()-interval '15 days' where id=pg_temp.u(18);
update auth.users set email_confirmed_at=null where id=pg_temp.u(19);

do $$
declare c1 text; c2 text; n integer;
begin
  perform pg_temp.login(1); c1 := public.zagraj_my_referral()->>'code';
  assert c1 ~ '^[A-HJ-NP-Z2-9]{8}$' and public.zagraj_my_referral()->>'code'=c1, 'stały kod';
  assert not public.zagraj_claim_referral(c1), 'samopolecenie';
  perform pg_temp.login(2);
  assert not public.zagraj_claim_referral('ZZZZZZZZ') and not public.zagraj_claim_referral(null), 'nieznany kod';
  assert public.zagraj_claim_referral(lower(c1)) and not public.zagraj_claim_referral(c1), 'tylko raz';
  assert pg_temp.bonus(1)=0 and pg_temp.bonus(2)=0, 'nic przed grą';
  c2 := public.zagraj_my_referral()->>'code';
  perform pg_temp.login(1);
  assert not public.zagraj_claim_referral(c2), 'wzajemne polecenie';
  perform pg_temp.play(2,'a'); perform pg_temp.play(2,'a'); perform pg_temp.play(2,'b');
  assert pg_temp.bonus(1)=100 and pg_temp.bonus(2)=100, 'po 100 tylko raz';
  assert public.zagraj_my_referral()->>'rewarded'='1';
  perform pg_temp.login(18); assert not public.zagraj_claim_referral(c1), 'stare konto';
  perform pg_temp.login(19); assert not public.zagraj_claim_referral(c1), 'niepotwierdzony mail';
  perform pg_temp.play(20,'a'); perform pg_temp.login(20); assert not public.zagraj_claim_referral(c1), 'konto z grą';
  for n in 3..14 loop
    perform pg_temp.login(n); assert public.zagraj_claim_referral(c1); perform pg_temp.play(n,'a');
    assert pg_temp.bonus(n)=100;
  end loop;
  assert pg_temp.bonus(1)=1000, 'limit 10 osób';
  perform set_config('test.anon','true',false);
  begin perform public.zagraj_my_referral(); raise exception 'gość ma kod'; exception when raise_exception then assert sqlerrm='AUTH_REQUIRED'; end;
  assert not has_function_privilege('anon','public.zagraj_claim_referral(text)','execute');
  assert not has_table_privilege('authenticated','public.zagraj_referrals','select') and not has_function_privilege('authenticated','public.zagraj_reward_referral()','execute');
end $$;
select 'ok: polecenia' as wynik;
