-- Disposable PostgreSQL database ONLY. Never run on Supabase production.
-- Minimal synthetic dependencies; not a substitute for real schema compatibility.
begin;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key, created_at timestamptz not null default now(), email_confirmed_at timestamptz, is_anonymous boolean default false, raw_user_meta_data jsonb default '{}');
create table public.zagraj_catalog_games(slug text primary key,published jsonb);
create table public.zagraj_token_ledger(id bigint generated always as identity primary key,user_id uuid not null references auth.users(id),kind text not null,source_key text not null,amount integer not null,label text,created_at timestamptz default now(),unique(user_id,source_key));
grant usage on schema auth to service_role;
grant select on auth.users to service_role;
grant select on public.zagraj_catalog_games to service_role;
grant select,insert on public.zagraj_token_ledger to service_role;
grant usage,select on sequence public.zagraj_token_ledger_id_seq to service_role;
insert into public.zagraj_catalog_games select 'game-'||i,jsonb_build_object('title','Game '||i) from generate_series(1,5) i;
commit;
