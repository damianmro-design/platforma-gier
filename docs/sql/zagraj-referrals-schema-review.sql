-- REVIEW ONLY. Central auth database. Do not apply to production.
begin;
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
 source text not null check(source in ('starter','referral','legacy','admin','purchase','tokens')),
 created_at timestamptz not null default now(),
 primary key(user_id,game_slug)
);
create table public.zagraj_game_access_policy (
 singleton boolean primary key default true check(singleton),
 capture_enabled boolean not null default false,
 rewards_enabled boolean not null default false,
 hosting_gate_enabled boolean not null default false,
 -- Zasady właściciela z 26.12.2026: gość gra 3 razy bez konta w dowolne gry,
 -- konto wybiera 3 dowolne gry i gra w nie bez limitu, dalej 1 polecenie = 1 Klucz, potem Żetony.
 guest_plays integer not null default 3 check(guest_plays between 0 and 100),
 starter_slots integer not null default 3 check(starter_slots between 0 and 100),
 overflow_tokens integer not null default 100 check(overflow_tokens between 0 and 100000),
 -- Gry poza programem: zawsze dostępne, nie zajmują miejsca (np. silnik, którego nie da się objąć blokadą).
 open_slugs text[] not null default '{}',
 check(not rewards_enabled or capture_enabled)
);
-- Decyzja właściciela z 26.12.2026: Zasięg (floor-party) jest zawsze dostępny i nie zajmuje miejsca.
insert into public.zagraj_game_access_policy(singleton,open_slugs) values(true,array['floor-party']);
-- Jedna definicja gry, która liczy się w programie: opublikowana i widoczna,
-- tak samo jak w public.zagraj_catalog_public().
create function public.zagraj_referral_game_eligible(p_published jsonb)
returns boolean language sql immutable security invoker set search_path='' as $$
 select coalesce(jsonb_typeof(p_published)='object' and coalesce((p_published->>'isVisible')::boolean,true),false);
$$;
revoke all on function public.zagraj_referral_game_eligible(jsonb) from public,anon,authenticated;
grant execute on function public.zagraj_referral_game_eligible(jsonb) to service_role;
-- Literówka w liście gier poza programem nie może wejść w życie razem z flagą.
create function public.zagraj_validate_access_policy()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.rewards_enabled or new.hosting_gate_enabled) and exists(
  select 1 from unnest(new.open_slugs) s(slug)
  where not exists(select 1 from public.zagraj_catalog_games g where g.slug=s.slug and public.zagraj_referral_game_eligible(g.published))) then
  raise exception 'Open games must be visible catalog games';
 end if;
 return new;
end;
$$;
revoke all on function public.zagraj_validate_access_policy() from public,anon,authenticated;
create trigger zagraj_validate_access_policy before insert or update on public.zagraj_game_access_policy
 for each row execute function public.zagraj_validate_access_policy();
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
commit;
