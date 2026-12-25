-- REVIEW ONLY. Never apply to production without approval.
-- Requires existing central auth/catalog/token schema. Superseded attribution RPC omitted.
begin;
-- zagraj-referrals-schema-review.sql
-- REVIEW ONLY. Central auth database. Do not apply to production.

create table public.zagraj_referral_codes (
 user_id uuid primary key references auth.users(id) on delete cascade,
 code text not null unique check (code ~ '^[A-Z0-9]{12,32}$'),
 created_at timestamptz not null default now()
);
create table public.zagraj_referrals (
 id uuid primary key default gen_random_uuid(),
 referrer_id uuid not null references auth.users(id) on delete cascade,
 referred_id uuid not null unique references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','qualified','rewarded','rejected')),
 created_at timestamptz not null default now(),
 qualified_at timestamptz,
 rewarded_at timestamptz,
 check(referrer_id <> referred_id),
 check(status not in ('qualified','rewarded') or qualified_at is not null),
 check(status <> 'rewarded' or rewarded_at is not null)
);
create index zagraj_referrals_referrer_idx on public.zagraj_referrals(referrer_id,status);
create table public.zagraj_referral_key_ledger (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 source_key text not null check(length(source_key) between 1 and 160),
 amount smallint not null check(amount in (-1,1)),
 created_at timestamptz not null default now(),
 unique(user_id,source_key)
);
create table public.zagraj_game_entitlements (
 user_id uuid not null references auth.users(id) on delete cascade,
 game_slug text not null references public.zagraj_catalog_games(slug) on delete restrict,
 source text not null check(source in ('referral','legacy','admin','purchase','tokens')),
 created_at timestamptz not null default now(),
 primary key(user_id,game_slug)
);
create table public.zagraj_game_access_policy (
 singleton boolean primary key default true check(singleton),
 capture_enabled boolean not null default false,
 rewards_enabled boolean not null default false,
 hosting_gate_enabled boolean not null default false,
 starter_slugs text[] not null default '{}',
 overflow_tokens integer check(overflow_tokens between 0 and 100000),
 check(cardinality(starter_slugs) in (0,3)),
 check(not hosting_gate_enabled or cardinality(starter_slugs)=3),
 check(not rewards_enabled or (capture_enabled and cardinality(starter_slugs)=3 and overflow_tokens is not null))
);
insert into public.zagraj_game_access_policy(singleton) values(true);
alter table public.zagraj_referral_codes enable row level security;
alter table public.zagraj_referrals enable row level security;
alter table public.zagraj_referral_key_ledger enable row level security;
alter table public.zagraj_game_entitlements enable row level security;
alter table public.zagraj_game_access_policy enable row level security;
revoke all on public.zagraj_referral_codes,public.zagraj_referrals,public.zagraj_referral_key_ledger,public.zagraj_game_entitlements,public.zagraj_game_access_policy from public,anon,authenticated;
grant select,insert,update,delete on public.zagraj_referral_codes,public.zagraj_referrals,public.zagraj_referral_key_ledger,public.zagraj_game_entitlements,public.zagraj_game_access_policy to service_role;
revoke all on sequence public.zagraj_referral_key_ledger_id_seq from public,anon,authenticated;
grant usage,select on sequence public.zagraj_referral_key_ledger_id_seq to service_role;
-- Follow-up: transactional RPCs, immutable audit history, validate distinct
-- starter slugs against eligible catalog, enforce state transitions and nonnegative
-- key balance under per-user locks, verify trusted signup/completion evidence.
-- No client grants or feature activation until integration tests and approval.


-- zagraj-referrals-code-review.sql
-- REVIEW ONLY. Requires zagraj-referrals-schema-review.sql.

create or replace function public.zagraj_get_or_create_referral_code(p_user uuid)
returns text language plpgsql security invoker set search_path='' as $$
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


-- zagraj-referrals-signup-trigger-review.sql
-- REVIEW ONLY. Requires referral schema. Do not execute on production.
-- Attribution occurs only on actual INSERT into auth.users, not login.
-- Signup metadata is an untrusted referral candidate, not proof of eligibility.

create or replace function public.zagraj_capture_signup_referral()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_code text; v_referrer uuid;
begin
 if coalesce(new.is_anonymous,false) then return new; end if;
 if not exists(select 1 from public.zagraj_game_access_policy where singleton and capture_enabled) then return new; end if;
 v_code := upper(trim(coalesce(new.raw_user_meta_data->>'zagraj_referral_candidate','')));
 if v_code !~ '^[A-Z0-9]{12,32}$' then return new; end if;
 select c.user_id into v_referrer from public.zagraj_referral_codes c
 join auth.users u on u.id=c.user_id
 where c.code=v_code and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false);
 if v_referrer is null or v_referrer=new.id then return new; end if;
 insert into public.zagraj_referrals(referrer_id,referred_id)
 values(v_referrer,new.id) on conflict(referred_id) do nothing;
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


-- zagraj-referrals-reward-review.sql
-- REVIEW ONLY. Requires referral schema and existing token ledger.
-- Trusted server must independently verify confirmed registration and mark referral qualified; policy pending approval.

create or replace function public.zagraj_reward_referral(p_referral uuid)
returns text language plpgsql security invoker set search_path='' as $$
declare r public.zagraj_referrals%rowtype; p public.zagraj_game_access_policy%rowtype; v_remaining bigint; v_keys bigint;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.rewards_enabled then return 'disabled'; end if;
 select * into r from public.zagraj_referrals where id=p_referral for update;
 if not found then return 'missing'; end if;
 if r.status='rewarded' then return 'already_rewarded'; end if;
 if r.status<>'qualified' then return 'not_qualified'; end if;
 if not exists(select 1 from auth.users where id=r.referred_id and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'not_confirmed'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_keys:'||r.referrer_id::text,0));
 -- Conservative initial policy: only catalog rows with published payload.
 -- Review actual availability semantics before enabling.
 select count(*) into v_remaining from public.zagraj_catalog_games g
 where g.published is not null and g.published <> 'null'::jsonb
 and not(g.slug=any(p.starter_slugs))
 and not exists(select 1 from public.zagraj_game_entitlements e where e.user_id=r.referrer_id and e.game_slug=g.slug);
 select coalesce(sum(amount),0) into v_keys from public.zagraj_referral_key_ledger where user_id=r.referrer_id;
 if v_keys < 0 then raise exception 'Invalid key balance'; end if;
 if v_remaining > v_keys then
 insert into public.zagraj_referral_key_ledger(user_id,source_key,amount) values(r.referrer_id,'referral:'||r.id::text,1);
 else
 if p.overflow_tokens is null or p.overflow_tokens<=0 then return 'overflow_not_configured'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_tokens:'||r.referrer_id::text,0));
 insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,label)
 values(r.referrer_id,'bonus','referral:'||r.id::text,p.overflow_tokens,'Nagroda za polecenie');
 end if;
 update public.zagraj_referrals set status='rewarded',rewarded_at=now() where id=r.id;
 return case when v_remaining>v_keys then 'key' else 'tokens' end;
end;
$$;
revoke all on function public.zagraj_reward_referral(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_reward_referral(uuid) to service_role;
-- Review existing token ledger constraints, lock convention and grants.
-- All future entitlement writers must share the key lock.
-- Qualification, catalog eligibility, legacy access and overflow policy not yet finalized.


-- zagraj-referrals-qualify-review.sql
-- REVIEW ONLY. Requires referral schema and reward function.
-- Proposed qualification: confirmed registration, no game completion requirement.

create or replace function public.zagraj_process_referral(p_referred uuid)
returns text language plpgsql security invoker set search_path='' as $$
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


-- zagraj-referrals-redeem-review.sql
-- REVIEW ONLY. Requires referral schema. Never apply to production without approval.

create or replace function public.zagraj_redeem_game_key(p_user uuid,p_slug text)
returns text language plpgsql security invoker set search_path='' as $$
declare p public.zagraj_game_access_policy%rowtype; v_balance bigint;
begin
 select * into p from public.zagraj_game_access_policy where singleton for share;
 if not found or not p.rewards_enabled then return 'disabled'; end if;
 if not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'ineligible'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_keys:'||p_user::text,0));
 if p_slug=any(p.starter_slugs) or exists(select 1 from public.zagraj_game_entitlements where user_id=p_user and game_slug=p_slug) then return 'already_owned'; end if;
 if not exists(select 1 from public.zagraj_catalog_games where slug=p_slug and published is not null and published<>'null'::jsonb) then return 'unavailable'; end if;
 select coalesce(sum(amount),0) into v_balance from public.zagraj_referral_key_ledger where user_id=p_user;
 if v_balance<1 then return 'insufficient_keys'; end if;
 insert into public.zagraj_game_entitlements(user_id,game_slug,source) values(p_user,p_slug,'referral') on conflict do nothing;
 if not found then return 'already_owned'; end if;
 insert into public.zagraj_referral_key_ledger(user_id,source_key,amount) values(p_user,'redeem:'||p_slug,-1);
 return 'unlocked';
end;
$$;
revoke all on function public.zagraj_redeem_game_key(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_redeem_game_key(uuid,text) to service_role;
-- Caller must derive p_user from verified session. All entitlement writers must
-- share the same per-user lock. Catalog eligibility and legacy access must be
-- finalized before enabling rewards. No entitlement revocation/re-redemption yet.


-- zagraj-host-access-review.sql
-- REVIEW ONLY. Requires referral schema in central auth database.

create or replace function public.zagraj_check_host_access(p_user uuid,p_slug text)
returns text language plpgsql security invoker set search_path='' as $$
declare p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton;
 if not found then return 'configuration_error'; end if;
 if not p.hosting_gate_enabled then return 'allowed'; end if;
 if p_user is null or not exists(select 1 from auth.users where id=p_user and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then return 'login_required'; end if;
 if not exists(select 1 from public.zagraj_catalog_games where slug=p_slug and published is not null and published<>'null'::jsonb) then return 'unavailable'; end if;
 if p_slug=any(p.starter_slugs) or exists(select 1 from public.zagraj_game_entitlements where user_id=p_user and game_slug=p_slug) then return 'allowed'; end if;
 return 'locked';
end;
$$;
revoke all on function public.zagraj_check_host_access(uuid,text) from public,anon,authenticated;
grant execute on function public.zagraj_check_host_access(uuid,text) to service_role;
-- Integrate with lib/platform-room-create.ts only after verified server identity
-- and server-only room creation rollout. External engines require their own gates.
-- Never use for join/recovery. Fail closed on RPC failure when gate is enabled.
-- Legacy entitlements must be backfilled before activation. Catalog eligibility
-- must be aligned with actual public availability. Verify service_role grants.


-- zagraj-legacy-access-review.sql
-- REVIEW ONLY. No execution on production. Requires referral schema.
-- Proposed policy: confirmed non-anonymous accounts created before approved cutoff
-- retain access to explicitly approved existing game slugs.

create or replace function public.zagraj_backfill_legacy_access(p_cutoff timestamptz,p_slugs text[],p_apply boolean default false)
returns bigint language plpgsql security invoker set search_path='' as $$
declare v_count bigint; v_user uuid; p public.zagraj_game_access_policy%rowtype;
begin
 select * into p from public.zagraj_game_access_policy where singleton for update;
 if not found or p.hosting_gate_enabled or p.rewards_enabled then raise exception 'Backfill requires disabled gate and rewards'; end if;
 if p_cutoff is null or p_cutoff>now() or coalesce(cardinality(p_slugs),0)=0 then raise exception 'Explicit historical cutoff and catalog required'; end if;
 if exists(select 1 from unnest(p_slugs) s(slug) where s.slug is null or not exists(select 1 from public.zagraj_catalog_games g where g.slug=s.slug and g.published is not null and g.published<>'null'::jsonb)) then raise exception 'Invalid catalog selection'; end if;
 if not p_apply then
 select count(*) into v_count from auth.users u cross join (select distinct unnest(p_slugs) as slug) s
 where u.created_at<p_cutoff and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
 and not exists(select 1 from public.zagraj_game_entitlements e where e.user_id=u.id and e.game_slug=s.slug);
 return v_count;
 end if;
 v_count:=0;
 for v_user in select id from auth.users where created_at<p_cutoff and email_confirmed_at is not null and not coalesce(is_anonymous,false) order by id loop
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('zagraj_referral_keys:'||v_user::text,0));
 insert into public.zagraj_game_entitlements(user_id,game_slug,source)
 select v_user,s.slug,'legacy' from (select distinct unnest(p_slugs) as slug) s
 on conflict do nothing;
 declare n bigint; begin get diagnostics n=row_count; v_count:=v_count+n; end;
 end loop;
 return v_count;
end;
$$;
revoke all on function public.zagraj_backfill_legacy_access(timestamptz,text[],boolean) from public,anon,authenticated;
grant execute on function public.zagraj_backfill_legacy_access(timestamptz,text[],boolean) to service_role;
-- Default is count-only. Explicit owner approval of cutoff, slugs and apply required.
-- Review shared auth account scope, unconfirmed accounts, historical availability,
-- audit/rollback, scale and service_role grants before isolated tests.


-- zagraj-referrals-dashboard-review.sql
-- REVIEW ONLY. Requires referral schema and code generator.

create or replace function public.zagraj_referral_dashboard(p_user uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.zagraj_game_access_policy%rowtype; v_code text;
begin
 select * into p from public.zagraj_game_access_policy where singleton;
 if not found or not p.capture_enabled then return jsonb_build_object('enabled',false); end if;
 v_code:=public.zagraj_get_or_create_referral_code(p_user);
 return jsonb_build_object('enabled',true,'code',v_code,
 'keys',(select coalesce(sum(amount),0) from public.zagraj_referral_key_ledger where user_id=p_user),
 'counts',(select jsonb_build_object('total',count(*),'rewarded',count(*) filter(where status='rewarded'),'pending',count(*) filter(where status in ('pending','qualified')),'rejected',count(*) filter(where status='rejected')) from public.zagraj_referrals where referrer_id=p_user),
 'games',(select coalesce(jsonb_agg(jsonb_build_object('slug',g.slug,'title',coalesce(g.published->>'title',g.slug),'owned',g.slug=any(p.starter_slugs) or exists(select 1 from public.zagraj_game_entitlements e where e.user_id=p_user and e.game_slug=g.slug)) order by g.slug),'[]'::jsonb) from public.zagraj_catalog_games g where g.published is not null and g.published<>'null'::jsonb),
 'history',(select coalesce(jsonb_agg(to_jsonb(h) order by h.created_at desc),'[]'::jsonb) from (select status,created_at,rewarded_at from public.zagraj_referrals where referrer_id=p_user order by created_at desc,id limit 50) h));
end;
$$;
revoke all on function public.zagraj_referral_dashboard(uuid) from public,anon,authenticated;
grant execute on function public.zagraj_referral_dashboard(uuid) to service_role;
-- Verified server session required. No referred account identifiers or emails.
-- Catalog eligibility and service_role privileges require isolated verification.


-- zagraj-referrals-worker-review.sql
-- REVIEW ONLY. Requires qualification and reward RPCs.

alter table public.zagraj_referrals add column reward_attempts integer not null default 0 check(reward_attempts>=0), add column reward_retry_at timestamptz;
create or replace function public.zagraj_process_referral_batch(p_limit integer default 25)
returns jsonb language plpgsql security invoker set search_path='' as $$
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
 if v_result in ('key','tokens','already_rewarded') then v_done:=v_done+1; else v_failed:=v_failed+1; end if;
 exception when others then v_result:=null; v_failed:=v_failed+1;
 end;
 if v_result is null or v_result not in ('key','tokens','already_rewarded') then
 update public.zagraj_referrals set reward_attempts=reward_attempts+1,reward_retry_at=now()+make_interval(mins=>least(1440,5*(1<<least(reward_attempts,8)))) where id=r.id;
 end if;
 end loop;
 return jsonb_build_object('enabled',true,'processed',v_done,'failed',v_failed,'manual_review',(select count(*) from public.zagraj_referrals where status in ('pending','qualified') and reward_attempts>=8));
end;
$$;
revoke all on function public.zagraj_process_referral_batch(integer) from public,anon,authenticated;
grant execute on function public.zagraj_process_referral_batch(integer) to service_role;
-- After eight failures, retain referral for manual review; never silently reject.
-- Before scheduling: test contention, retry timing and alert on failures.


-- zagraj-referrals-milestones-review.sql
-- REVIEW ONLY. No XP or token grants from this read model.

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


-- zagraj-referrals-notifications-review.sql
-- REVIEW ONLY. Derive notifications from committed reward ledgers.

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


-- zagraj-referrals-admin-summary-review.sql
-- REVIEW ONLY. Server must verify administrator authorization before calling.

create function public.zagraj_referral_admin_summary()
returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object(
 'codes',(select count(*) from public.zagraj_referral_codes),
 'referrals',(select jsonb_build_object('total',count(*),'pending',count(*) filter(where status='pending'),'qualified',count(*) filter(where status='qualified'),'rewarded',count(*) filter(where status='rewarded'),'rejected',count(*) filter(where status='rejected')) from public.zagraj_referrals),
 'keys_issued',(select coalesce(sum(amount),0) from public.zagraj_referral_key_ledger where amount>0),
 'keys_spent',(select coalesce(-sum(amount),0) from public.zagraj_referral_key_ledger where amount<0),
 'tokens_issued',(select coalesce(sum(amount),0) from public.zagraj_token_ledger where kind='bonus' and source_key like 'referral:%'),
 'games_unlocked',(select count(*) from public.zagraj_game_entitlements where source='referral'));
$$;
revoke all on function public.zagraj_referral_admin_summary() from public,anon,authenticated;
grant execute on function public.zagraj_referral_admin_summary() to service_role;
-- Verify token source convention against reward RPC. No user PII or mutations.

commit;
