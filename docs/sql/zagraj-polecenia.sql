-- Żetony za polecenie zaGRAj.
-- Baza kont (ggxfccvrswbnxfuavnht). Uruchamiać dopiero po zgodzie właściciela, PRZED publikacją strony.
-- Nagroda 100 żetonów dla obu osób, gdy zaproszona ma nowe, potwierdzone konto i ukończy pierwszą grę.
begin;
-- Nie ustawiaj się w kolejce przed graczami: gdy tabela jest zajęta, przerwij i spróbuj później.
set local lock_timeout = '1s';

create table if not exists public.zagraj_referral_codes(
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$')
);
create table if not exists public.zagraj_referrals(
  invited_id uuid primary key references auth.users(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  rewarded_at timestamptz,
  check (invited_id <> inviter_id)
);
create index if not exists zagraj_referrals_inviter on public.zagraj_referrals(inviter_id);
alter table public.zagraj_referral_codes enable row level security;
alter table public.zagraj_referrals enable row level security;
revoke all on public.zagraj_referral_codes, public.zagraj_referrals from public, anon, authenticated;

-- Własny kod i licznik zaproszeń.
create or replace function public.zagraj_my_referral()
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  me uuid := public.zagraj_require_player();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  my_code text;
begin
  select code into my_code from public.zagraj_referral_codes where user_id=me;
  while my_code is null loop
    bytes := decode(replace(gen_random_uuid()::text,'-',''),'hex');
    -- Bajty 6 i 8 w UUID v4 mają stałe bity, dlatego bierzemy inne.
    select string_agg(substr(alphabet,(get_byte(bytes,i)%32)+1,1),'') into my_code
    from unnest(array[0,1,2,3,4,5,10,11]) i;
    insert into public.zagraj_referral_codes(user_id,code) values(me,my_code) on conflict do nothing;
    select code into my_code from public.zagraj_referral_codes where user_id=me;
  end loop;
  return jsonb_build_object('code',my_code,
    'joined',(select count(*) from public.zagraj_referrals where inviter_id=me),
    'rewarded',(select count(*) from public.zagraj_referrals where inviter_id=me and rewarded_at is not null));
end;
$$;

-- Zapisuje, kto kogo zaprosił. Tylko nowe konto (do 14 dni), które nie ma jeszcze żadnej gry.
create or replace function public.zagraj_claim_referral(p_code text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare
  me uuid := public.zagraj_require_player();
  inviter uuid;
begin
  select user_id into inviter from public.zagraj_referral_codes where code=upper(btrim(p_code));
  if inviter is null or inviter=me then return false; end if;
  if not exists (select 1 from auth.users where id=me and email_confirmed_at is not null and created_at>now()-interval '14 days')
     or exists (select 1 from public.zagraj_token_ledger where user_id=me and kind='game')
     -- Dwie osoby nie mogą polecić się nawzajem.
     or exists (select 1 from public.zagraj_referrals where invited_id=inviter and inviter_id=me) then return false; end if;
  insert into public.zagraj_referrals(invited_id,inviter_id) values(me,inviter) on conflict do nothing;
  return found;
end;
$$;

-- Wpis „game” w księdze powstaje tylko z serwera, po potwierdzonej grze.
create or replace function public.zagraj_reward_referral()
returns trigger language plpgsql security definer set search_path to '' as $$
declare
  inviter uuid;
  monthly integer;
begin
  update public.zagraj_referrals set rewarded_at=now()
  where invited_id=new.user_id and rewarded_at is null
  returning inviter_id into inviter;
  if inviter is null then return null; end if;

  insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,label)
  values(new.user_id,'bonus','referral:joined',100,'Dołączenie z polecenia') on conflict do nothing;

  -- Najwyżej 10 nagród w ciągu 30 dni. Blokada pilnuje limitu, gdy dwie osoby skończą grę naraz.
  perform pg_advisory_xact_lock(hashtextextended('zagraj_referral:'||inviter::text,0));
  select count(*) into monthly from public.zagraj_token_ledger
  where user_id=inviter and source_key like 'referral:friend:%' and created_at>now()-interval '30 days';
  if monthly<10 then
    insert into public.zagraj_token_ledger(user_id,kind,source_key,amount,label)
    values(inviter,'bonus','referral:friend:'||new.user_id::text,100,'Polecenie znajomemu') on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists zagraj_reward_referral on public.zagraj_token_ledger;
create trigger zagraj_reward_referral after insert on public.zagraj_token_ledger
for each row when (new.kind='game') execute function public.zagraj_reward_referral();

revoke all on function public.zagraj_my_referral() from public, anon;
revoke all on function public.zagraj_claim_referral(text) from public, anon;
revoke all on function public.zagraj_reward_referral() from public, anon, authenticated;
grant execute on function public.zagraj_my_referral() to authenticated;
grant execute on function public.zagraj_claim_referral(text) to authenticated;

commit;
