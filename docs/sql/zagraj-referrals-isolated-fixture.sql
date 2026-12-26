-- Disposable PostgreSQL database ONLY. Never run on Supabase production.
-- Minimal synthetic dependencies that mirror the privileges observed on the
-- central project (read-only check, 2026-12-26):
--  * migrations run as a NON-superuser owner with BYPASSRLS ("postgres" there, app_owner here),
--  * service_role has USAGE on schema auth but NO privileges on auth.users,
--  * new objects in public are granted to anon/authenticated/service_role by default.
begin;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role supabase_auth_admin nologin;
create role app_owner nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key, email text, created_at timestamptz not null default now(), email_confirmed_at timestamptz, is_anonymous boolean not null default false, raw_app_meta_data jsonb default '{"provider":"email"}', raw_user_meta_data jsonb default '{}');
alter table auth.users owner to supabase_auth_admin;
alter schema auth owner to supabase_auth_admin;
grant usage on schema auth to app_owner,anon,authenticated,service_role;
grant all on auth.users to app_owner;
grant usage,create on schema public to app_owner;
grant usage on schema public to anon,authenticated,service_role;
alter default privileges for role app_owner in schema public grant all on tables to anon,authenticated,service_role;
alter default privileges for role app_owner in schema public grant all on sequences to anon,authenticated,service_role;
alter default privileges for role app_owner in schema public grant execute on functions to anon,authenticated,service_role;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
set role app_owner;
create table public.zagraj_admin_members(user_id uuid primary key references auth.users(id) on delete cascade,role text not null,active boolean not null default true);
create table public.zagraj_admin_audit(id bigint generated always as identity primary key,actor_id uuid references auth.users(id) on delete set null,action text not null,target_type text not null,target_id text,before_state jsonb,after_state jsonb,created_at timestamptz not null default now());
alter table public.zagraj_admin_members enable row level security;
alter table public.zagraj_admin_audit enable row level security;
create table public.zagraj_catalog_games(slug text primary key,published jsonb);
alter table public.zagraj_catalog_games enable row level security;
create table public.zagraj_token_ledger(
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('game','level','badge','bonus','spend','refund')),
 source_key text not null check(char_length(source_key) between 1 and 160),
 amount integer not null check(amount between -100000 and 100000),
 game_day date,
 label text check(label is null or char_length(label)<=80),
 created_at timestamptz not null default now(),
 unique(user_id,source_key));
alter table public.zagraj_token_ledger enable row level security;
-- Only the columns that the external engine gate reads.
create table public.games(id uuid primary key default gen_random_uuid(),code text not null unique,host_user_id uuid not null,is_test_mode boolean not null default false,current_phase text not null default 'lobby');
insert into public.zagraj_catalog_games select 'game-'||i,jsonb_build_object('title','Game '||i,'isVisible',true) from generate_series(1,5) i;
insert into public.zagraj_catalog_games values
 ('game-hidden','{"title":"Hidden","isVisible":false}'),
 ('game-draft',null),
 ('floor-party','{"title":"Zasięg","isVisible":false}'),
 ('polowanie-na-milionera','{"title":"Polowanie","isVisible":false}');
reset role;
commit;
