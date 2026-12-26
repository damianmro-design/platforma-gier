-- Disposable local Supabase stack ONLY (CI). Uses the real auth schema and default grants.
create table public.zagraj_catalog_games(slug text primary key,published jsonb);
alter table public.zagraj_catalog_games enable row level security;
create table public.zagraj_token_ledger(
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null,source_key text not null,amount integer not null,game_day date,label text,
 created_at timestamptz not null default now(),unique(user_id,source_key));
alter table public.zagraj_token_ledger enable row level security;
create table public.zagraj_admin_members(user_id uuid primary key references auth.users(id) on delete cascade,role text not null,active boolean not null default true);
alter table public.zagraj_admin_members enable row level security;
create table public.zagraj_admin_audit(id bigint generated always as identity primary key,actor_id uuid,action text not null,target_type text not null,target_id text,before_state jsonb,after_state jsonb,created_at timestamptz not null default now());
alter table public.zagraj_admin_audit enable row level security;
create table public.games(id uuid primary key default gen_random_uuid(),code text not null unique,host_user_id uuid not null,is_test_mode boolean not null default false);
alter table public.games enable row level security;
create policy "Hosts can create own games" on public.games for insert to authenticated with check((select auth.uid())=host_user_id);
insert into public.zagraj_catalog_games select s,jsonb_build_object('title',s,'isVisible',true) from unnest(array[
 'akta-nocy','co-ludzie-powiedza','floor-party','pod-przykrywka','polowanie-na-milionera','szyfr','tylko-my','va-banque','zakrecone-haslo']) s;
