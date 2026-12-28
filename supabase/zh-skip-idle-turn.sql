-- Zastosowane 28.12.2026 w bazie „platforma-gier” (migracja zh_skip_idle_turn) za zgodą właściciela.
-- Zakręcone Hasło: gdy ktoś w swojej turze nic nie robi, inny gracz może oddać kolejkę dalej.
-- Pierwszy raz po 60 s bez ruchu, a dla osoby już raz pominiętej w tej grze po 20 s. Punkty zostają.
begin;
alter table app_private.zh_scores add column if not exists idle_skips integer not null default 0;

create or replace function app_private.skip_zh_turn_internal(p_code text, p_player_token uuid, p_active_player_id uuid)
returns jsonb language plpgsql security definer set search_path to 'app_private', 'pg_temp' as $function$
declare
  target_room app_private.platform_rooms%rowtype;
  s app_private.zh_game_state%rowtype;
  caller uuid;
  idle_name text;
  skips integer;
  event jsonb;
begin
  select * into target_room from app_private.platform_rooms
  where code=upper(trim(p_code)) and game_slug='zakrecone-haslo' and status='active' and expires_at>now() limit 1;
  if target_room.id is null then raise exception 'Game not active'; end if;

  select id into caller from app_private.room_players where room_id=target_room.id and player_token=p_player_token limit 1;
  if caller is null then raise exception 'Player not found'; end if;

  select * into s from app_private.zh_game_state where room_id=target_room.id for update;
  -- Dwie osoby mogą kliknąć naraz. Druga nie może pominąć już następnego gracza.
  if s.mode not in ('await_spin','choose_letter') or s.active_player_id is distinct from p_active_player_id then
    raise exception 'Turn already changed';
  end if;
  if s.active_player_id=caller then raise exception 'Not your turn to skip'; end if;

  select z.idle_skips, p.display_name into skips, idle_name
  from app_private.zh_scores z join app_private.room_players p on p.id=z.player_id
  where z.room_id=target_room.id and z.player_id=s.active_player_id;
  if s.updated_at > clock_timestamp() - (case when coalesce(skips,0)>0 then interval '20 seconds' else interval '60 seconds' end) then
    raise exception 'Too early to skip';
  end if;

  update app_private.zh_scores set idle_skips=idle_skips+1 where room_id=target_room.id and player_id=s.active_player_id;
  event := jsonb_build_object('type','skip','playerId',s.active_player_id,'playerName',idle_name,'at',clock_timestamp());
  update app_private.zh_game_state
  set active_player_id=app_private.zh_next_player(target_room.id,s.active_player_id),
      mode='await_spin', spin_label=null, spin_value=null, spin_segment=null,
      last_event=event, updated_at=now()
  where room_id=target_room.id;
  return event;
end;
$function$;

create or replace function public.skip_zh_turn(p_code text, p_player_token uuid, p_active_player_id uuid)
returns jsonb language sql set search_path to 'public', 'app_private', 'pg_temp' as $function$
  select app_private.skip_zh_turn_internal(p_code,p_player_token,p_active_player_id);
$function$;
grant execute on function public.skip_zh_turn(text,uuid,uuid) to anon, authenticated;
commit;
