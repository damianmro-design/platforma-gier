-- „Co Wy na to?” etap 2: tryb szybki (00 → 01 → 02 → 04 → Finał) obok pełnego „Wielkiego wieczoru”.
-- Zgodne wstecz: pokój bez wpisu w clp_room_config gra pełne 9 rund.
-- Uruchamiać na bazie pokoi dopiero po zgodzie właściciela, po clp-bank-pytan.sql.
create table if not exists app_private.clp_room_config(
  room_id uuid primary key references app_private.platform_rooms(id) on delete cascade,
  mode text not null check (mode in ('szybki','wieczor'))
);
alter table app_private.clp_room_config enable row level security;
revoke all on app_private.clp_room_config from public, anon, authenticated;

create or replace function app_private.clp_is_quick(p_room_id uuid)
returns boolean language sql stable set search_path to '' as $$
  select exists(select 1 from app_private.clp_room_config c where c.room_id=p_room_id and c.mode='szybki');
$$;

-- Losuje pytania jak dotąd, a w trybie szybkim zostawia tylko te do rozgrywanych rund (11 zamiast 19).
create or replace function app_private.configure_clp_room_mode_internal(p_code text,p_host_token uuid,p_pack text,p_mode text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare
  target_id uuid;
begin
  if p_mode is null or p_mode not in ('szybki','wieczor') then return false; end if;
  if not app_private.configure_clp_room_internal(p_code,p_host_token,p_pack) then return false; end if;

  select id into target_id from app_private.platform_rooms
  where code=upper(trim(p_code)) and host_token=p_host_token and game_slug='co-ludzie-powiedza';

  insert into app_private.clp_room_config(room_id,mode) values(target_id,p_mode)
  on conflict(room_id) do update set mode=excluded.mode;

  if p_mode='szybki' then
    delete from app_private.clp_room_questions where room_id=target_id and round in ('r3','r7');
  end if;
  return true;
end;
$$;

create or replace function public.configure_clp_room_mode(p_code text,p_host_token uuid,p_pack text,p_mode text)
returns boolean language sql security definer set search_path to '' as $$
  select app_private.configure_clp_room_mode_internal(p_code,p_host_token,p_pack,p_mode);
$$;

create or replace function public.get_clp_room_mode(p_code text)
returns text language sql stable security definer set search_path to '' as $$
  select case when app_private.clp_is_quick(r.id) then 'szybki' else 'wieczor' end
  from app_private.platform_rooms r
  where r.code=upper(trim(p_code)) and r.game_slug='co-ludzie-powiedza' and r.expires_at>now();
$$;

-- Wejście do finału prosto z „Mniejszości”; zasady bonusu takie same jak po „Pojedynku”.
create or replace function app_private.clp_start_final(p_room_id uuid)
returns void language plpgsql set search_path to '' as $$
begin
  update app_private.clp_game_state
  set final_start_score_a=score_a,
      final_start_score_b=score_b,
      score_a=case when score_a>score_b then 50 else 0 end,
      score_b=case when score_b>score_a then 50 else 0 end,
      final_question_index=0,
      final_mode='predict',
      final_winner=null,
      final_last_event=jsonb_build_object(
        'type','final_started',
        'previousScoreA',score_a,
        'previousScoreB',score_b,
        'bonusTeam',case when score_a>score_b then 'A' when score_b>score_a then 'B' else null end,
        'bonusPoints',case when score_a=score_b then 0 else 50 end
      ),
      updated_at=now()
  where room_id=p_room_id;
  update app_private.platform_rooms set game_phase='final' where id=p_room_id;
end;
$$;

revoke all on function app_private.clp_is_quick(uuid) from public, anon, authenticated;
revoke all on function app_private.clp_start_final(uuid) from public, anon, authenticated;
revoke all on function app_private.configure_clp_room_mode_internal(text,uuid,text,text) from public, anon, authenticated;
revoke all on function public.configure_clp_room_mode(text,uuid,text,text) from public;
revoke all on function public.get_clp_room_mode(text) from public;
grant execute on function public.configure_clp_room_mode(text,uuid,text,text) to anon, authenticated, service_role;
grant execute on function public.get_clp_room_mode(text) to anon, authenticated, service_role;

-- Trzy istniejące funkcje: rozgrzewka (3 pytania), po rundzie 02 od razu 04, po 04 finał.
do $do$
declare
  src text;
  new_src text;
begin
  src := pg_catalog.pg_get_functiondef('app_private.advance_clp_phase_internal(text,uuid)'::regprocedure);
  if strpos(src,'clp_is_quick')=0 then
    new_src := replace(src,'having count(a.id)=6',
      'having count(a.id) filter (where not app_private.clp_is_quick(target_room.id) or a.question_key in (''dziesiec_tysiecy'',''poranek'',''wieczor''))
      = case when app_private.clp_is_quick(target_room.id) then 3 else 6 end');
    if new_src=src then raise exception 'advance: brak miejsca zmiany'; end if;
    execute new_src;
  end if;

  src := pg_catalog.pg_get_functiondef('app_private.next_clp_round2_question_internal(text,uuid)'::regprocedure);
  if strpos(src,'clp_is_quick')=0 then
    new_src := replace(src,'  if next_index >= 3 then
','  if next_index >= 3 and app_private.clp_is_quick(r.id) then
    update app_private.platform_rooms set game_phase=''round_4'' where id=r.id;
    return ''round_4'';
  end if;

  if next_index >= 3 then
');
    if new_src=src then raise exception 'round2: brak miejsca zmiany'; end if;
    execute new_src;
  end if;

  src := pg_catalog.pg_get_functiondef('app_private.next_clp_round4_question_internal(text,uuid)'::regprocedure);
  if strpos(src,'clp_is_quick')=0 then
    new_src := replace(src,'  if next_index >= total_questions then
','  if next_index >= total_questions and app_private.clp_is_quick(r.id) then
    perform app_private.clp_start_final(r.id);
    return ''final'';
  end if;

  if next_index >= total_questions then
');
    if new_src=src then raise exception 'round4: brak miejsca zmiany'; end if;
    execute new_src;
  end if;
end;
$do$;
