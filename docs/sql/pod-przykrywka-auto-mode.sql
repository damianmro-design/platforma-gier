-- Pod Przykrywką: tryb bez prowadzącego + bezpieczny odczyt stanu (projekt pokoi glcjetxskjnlbeegirln).
-- Krok 1 (dodaje nowe obiekty, nie zmienia istniejących): tabela trybu, konfiguracja, get_pp_state_secure.
-- Krok 2 (po wdrożeniu kodu): odebranie anon/authenticated dostępu do starej get_pp_state, która
-- bez tokenu gracza zwracała stan prowadzącego (z hasłem Agentów) każdemu, kto zna kod pokoju.

begin;

create table if not exists app_private.pp_room_config (
  room_id uuid primary key references app_private.platform_rooms(id) on delete cascade,
  play_mode text not null default 'host' check (play_mode in ('host','auto')),
  created_at timestamptz not null default now()
);
alter table app_private.pp_room_config enable row level security;

create or replace function app_private.configure_pp_room_internal(p_code text, p_host_token uuid, p_play_mode text)
returns boolean language plpgsql security definer set search_path to 'app_private','pg_temp' as $$
declare target_room_id uuid;
begin
  if p_play_mode not in ('host','auto') then raise exception 'Invalid Pod Przykrywka mode'; end if;
  select id into target_room_id from app_private.platform_rooms
  where code=upper(trim(p_code)) and host_token=p_host_token and game_slug='pod-przykrywka'
    and status='lobby' and expires_at>now()
  limit 1;
  if target_room_id is null then return false; end if;
  insert into app_private.pp_room_config(room_id,play_mode) values(target_room_id,p_play_mode)
  on conflict(room_id) do update set play_mode=excluded.play_mode;
  return true;
end $$;

create or replace function app_private.get_pp_room_mode_internal(p_code text)
returns text language sql stable security definer set search_path to 'app_private','pg_temp' as $$
  select coalesce((select c.play_mode from app_private.pp_room_config c
    join app_private.platform_rooms r on r.id=c.room_id
    where r.code=upper(trim(p_code)) and r.game_slug='pod-przykrywka' limit 1),'host');
$$;

-- Stan gry: gracz dostaje swój widok; widok prowadzącego tylko z ważnym tokenem prowadzącego
-- i tylko w trybie z prowadzącym (w trybie bez prowadzącego twórca pokoju jest graczem).
create or replace function app_private.get_pp_state_secure_internal(p_code text, p_player_token uuid, p_host_token uuid)
returns jsonb language plpgsql security definer set search_path to 'app_private','pg_temp' as $$
begin
  if p_player_token is not null then
    return app_private.get_pp_state_internal(p_code, p_player_token);
  end if;
  if p_host_token is null then return null; end if;
  if not exists(select 1 from app_private.platform_rooms r
      where r.code=upper(trim(p_code)) and r.host_token=p_host_token and r.game_slug='pod-przykrywka') then
    return null;
  end if;
  if app_private.get_pp_room_mode_internal(p_code)='auto' then return null; end if;
  return app_private.get_pp_state_internal(p_code, null);
end $$;

create or replace function public.configure_pp_room(p_code text, p_host_token uuid, p_play_mode text)
returns boolean language sql security definer set search_path to '' as $$
  select app_private.configure_pp_room_internal(p_code, p_host_token, p_play_mode);
$$;
create or replace function public.get_pp_room_mode(p_code text)
returns text language sql stable security definer set search_path to '' as $$
  select app_private.get_pp_room_mode_internal(p_code);
$$;
create or replace function public.get_pp_state_secure(p_code text, p_player_token uuid default null, p_host_token uuid default null)
returns jsonb language sql security definer set search_path to '' as $$
  select app_private.get_pp_state_secure_internal(p_code, p_player_token, p_host_token);
$$;

revoke all on function app_private.configure_pp_room_internal(text,uuid,text) from public, anon, authenticated;
revoke all on function app_private.get_pp_room_mode_internal(text) from public, anon, authenticated;
revoke all on function app_private.get_pp_state_secure_internal(text,uuid,uuid) from public, anon, authenticated;
grant execute on function public.configure_pp_room(text,uuid,text) to anon, authenticated;
grant execute on function public.get_pp_room_mode(text) to anon, authenticated;
grant execute on function public.get_pp_state_secure(text,uuid,uuid) to anon, authenticated;

commit;

-- Krok 2, dopiero po wdrożeniu kodu korzystającego z get_pp_state_secure:
-- revoke execute on function public.get_pp_state(text,uuid) from anon, authenticated;
