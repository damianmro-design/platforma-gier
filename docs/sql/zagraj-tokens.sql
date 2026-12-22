-- Żetony zaGRAj (projekt auth: ggxfccvrswbnxfuavnht).
-- Żetonów nie da się kupić. Nalicza je tylko serwer zaGRAj (service_role) na podstawie
-- potwierdzonych wyników gier. Gracz może tylko odczytać swoje saldo i historię.
-- Zasady: ukończona gra +20, wygrana +30 więcej, nowa odznaka +50, nowy poziom +100.
-- Za gry i wygrane najwyżej 200 żetonów dziennie (liczy się dzień rozegrania gry).

create table if not exists public.zagraj_token_ledger (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check (kind in ('game','level','badge','bonus','spend','refund')),
 source_key text not null check (char_length(source_key) between 1 and 160),
 amount integer not null check (amount between -100000 and 100000),
 game_day date,
 label text check (label is null or char_length(label) <= 80),
 created_at timestamptz not null default now(),
 unique (user_id, source_key)
);
create index if not exists zagraj_token_ledger_user_day on public.zagraj_token_ledger(user_id, game_day) where kind='game';
create index if not exists zagraj_token_ledger_user_recent on public.zagraj_token_ledger(user_id, id desc);
alter table public.zagraj_token_ledger enable row level security;
revoke all on public.zagraj_token_ledger from public, anon, authenticated;

create table if not exists public.zagraj_token_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 level integer not null default 1 check (level between 1 and 15),
 badges integer not null default 0 check (badges between 0 and 1000),
 updated_at timestamptz not null default now()
);
alter table public.zagraj_token_progress enable row level security;
revoke all on public.zagraj_token_progress from public, anon, authenticated;

-- p_games: [{"key":"va-banque|2026-09-23T10:00:00Z","day":"2026-09-23","won":true,"game":"va-banque"}]
create or replace function public.zagraj_credit_tokens(p_user uuid, p_games jsonb, p_level integer, p_badges integer)
returns integer language plpgsql security definer set search_path='' as $$
declare
 daily_cap constant integer := 200;
 g record; v_used integer; v_amount integer; v_progress record; i integer; v_balance integer;
begin
 if p_user is null or not exists(select 1 from auth.users where id=p_user) then raise exception 'Invalid user'; end if;
 if p_level is null or p_level not between 1 and 15 or p_badges is null or p_badges not between 0 and 1000 then raise exception 'Invalid progress'; end if;
 if p_games is null or jsonb_typeof(p_games)<>'array' or jsonb_array_length(p_games)>400 then raise exception 'Invalid games'; end if;
 -- Jedno naliczanie na gracza naraz.
 perform pg_advisory_xact_lock(hashtextextended('zagraj_tokens:'||p_user::text, 0));

 for g in
  select distinct on (x->>'key')
   left(x->>'key',150) as key, (x->>'day')::date as day, coalesce((x->>'won')::boolean,false) as won, left(coalesce(x->>'game',''),40) as game
  from jsonb_array_elements(p_games) x
  where x->>'key' is not null and char_length(x->>'key') between 1 and 150
   and x->>'day' ~ '^\d{4}-\d{2}-\d{2}$'
   and (x->>'day')::date <= (now() at time zone 'Europe/Warsaw')::date + 1
  order by x->>'key'
 loop
  continue when exists(select 1 from public.zagraj_token_ledger where user_id=p_user and source_key='game:'||g.key);
  select coalesce(sum(amount),0) into v_used from public.zagraj_token_ledger where user_id=p_user and kind='game' and game_day=g.day;
  v_amount := greatest(0, least(20 + case when g.won then 30 else 0 end, daily_cap - v_used));
  insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,game_day,label)
  values(p_user,'game','game:'||g.key,v_amount,g.day,nullif(g.game,'')||case when g.won then ':won' else '' end)
  on conflict(user_id,source_key) do nothing;
 end loop;

 insert into public.zagraj_token_progress(user_id) values(p_user) on conflict(user_id) do nothing;
 select * into v_progress from public.zagraj_token_progress where user_id=p_user for update;
 for i in (v_progress.level+1)..p_level loop
  insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,label) values(p_user,'level','level:'||i,100,i::text) on conflict do nothing;
 end loop;
 for i in (v_progress.badges+1)..p_badges loop
  insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,label) values(p_user,'badge','badge:'||i,50,null) on conflict do nothing;
 end loop;
 update public.zagraj_token_progress set level=greatest(level,p_level), badges=greatest(badges,p_badges), updated_at=now() where user_id=p_user;

 select coalesce(sum(amount),0) into v_balance from public.zagraj_token_ledger where user_id=p_user;
 return v_balance;
end $$;
revoke all on function public.zagraj_credit_tokens(uuid,jsonb,integer,integer) from public, anon, authenticated, service_role;
grant execute on function public.zagraj_credit_tokens(uuid,jsonb,integer,integer) to service_role;

create or replace function public.zagraj_my_tokens()
returns jsonb language sql stable security definer set search_path='' as $$
 select case when auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then null else jsonb_build_object(
  'balance', coalesce((select sum(amount) from public.zagraj_token_ledger where user_id=auth.uid()),0),
  'today', coalesce((select sum(amount) from public.zagraj_token_ledger where user_id=auth.uid() and kind='game' and game_day=(now() at time zone 'Europe/Warsaw')::date),0),
  'dailyCap', 200,
  'synced', exists(select 1 from public.zagraj_token_progress where user_id=auth.uid()),
  'history', coalesce((select jsonb_agg(jsonb_build_object('kind',h.kind,'amount',h.amount,'label',h.label,'day',h.game_day,'at',h.created_at) order by h.id desc)
    from (select * from public.zagraj_token_ledger where user_id=auth.uid() order by id desc limit 30) h),'[]'::jsonb)
 ) end
$$;
revoke all on function public.zagraj_my_tokens() from public, anon, authenticated;
grant execute on function public.zagraj_my_tokens() to authenticated;
