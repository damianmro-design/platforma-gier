-- Co Wy na to?: gra nie czeka na osobę, która wyszła albo ma zgaszony telefon.
-- Po 45 sekundach ciszy odpowiada za nią następna osoba z tej samej drużyny.
-- Gdy wróci, znowu dostaje swoją kolejkę. Tabele bez zmian.

create or replace function app_private.clp_active_answerer(p_room_id uuid, p_team text, p_seq integer)
returns uuid language sql stable security definer set search_path to '' as $$
  with team_players as (
    select
      p.id,
      (p.is_bot or p.last_seen_at > now() - interval '45 seconds') as online,
      row_number() over (order by p.joined_at, p.id) - 1 as rn,
      count(*) over () as team_count
    from app_private.room_players p
    where p.room_id = p_room_id
      and p.team = p_team
  )
  select id
  from team_players
  order by online desc, (rn - (p_seq % team_count) + team_count) % team_count
  limit 1;
$$;

create or replace function app_private.clp_round1_current_answerer(p_room_id uuid, p_team text, p_seq integer)
returns uuid language sql stable security definer set search_path to '' as $$
  select app_private.clp_active_answerer(p_room_id, p_team, p_seq);
$$;

create or replace function app_private.clp_round2_predictor(p_room_id uuid, p_team text, p_question_index integer)
returns uuid language sql stable security definer set search_path to '' as $$
  select app_private.clp_active_answerer(p_room_id, p_team, p_question_index);
$$;

-- Telefon gracza melduje się co kilkanaście sekund. Przy okazji domyka głosowanie
-- w rundzie 5, gdy brakuje już tylko głosów osób nieobecnych.
create or replace function app_private.clp_heartbeat_internal(p_code text, p_player_token uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare
  r app_private.platform_rooms%rowtype;
  s app_private.clp_game_state%rowtype;
  q_key text;
begin
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code))
    and game_slug = 'co-ludzie-powiedza'
    and status = 'active'
    and expires_at > now()
  limit 1;
  if r.id is null then return; end if;

  update app_private.room_players
  set last_seen_at = now()
  where room_id = r.id
    and player_token = p_player_token
    and (last_seen_at is null or last_seen_at < now() - interval '8 seconds');

  if r.game_phase is distinct from 'round_5' then return; end if;

  select * into s from app_private.clp_game_state where room_id = r.id for update;
  if s.round5_mode is distinct from 'vote' then return; end if;

  select question_key into q_key
  from app_private.clp_round5_questions
  order by position
  offset s.round5_question_index
  limit 1;

  if (select count(*) from app_private.clp_round5_votes v
      join app_private.room_players p on p.id = v.voter_id
      where v.room_id = r.id and v.question_key = q_key
        and (p.is_bot or p.last_seen_at > now() - interval '45 seconds')) >= 2
    and not exists (
      select 1 from app_private.room_players p
      where p.room_id = r.id
        and (p.is_bot or p.last_seen_at > now() - interval '45 seconds')
        and not exists (
          select 1 from app_private.clp_round5_votes v
          where v.room_id = r.id and v.question_key = q_key and v.voter_id = p.id
        )
    )
  then
    update app_private.clp_game_state
    set round5_mode = 'predict',
        round5_last_event = jsonb_build_object('type', 'voting_complete'),
        updated_at = now()
    where room_id = r.id;
  end if;
end $$;

create or replace function public.clp_heartbeat(p_code text, p_player_token uuid)
returns void language sql security definer set search_path to '' as $$
  select app_private.clp_heartbeat_internal(p_code, p_player_token);
$$;

-- Rozgrzewka: nie czekamy na osoby nieobecne, jeśli reszta skończyła.
do $mig$
declare
  d text := pg_get_functiondef('app_private.advance_clp_phase_internal(text,uuid)'::regprocedure);
  stare text := 'if total_players<4 or complete_players<>total_players then';
  nowe text := $n$if total_players<4 or (complete_players<>total_players and (
    (select count(*) from app_private.room_players p
     where p.room_id=target_room.id
       and p.last_seen_at > now() - interval '45 seconds') < 2
    or exists (
      select 1 from app_private.room_players p
      where p.room_id=target_room.id
        and (p.is_bot or p.last_seen_at > now() - interval '45 seconds')
        and (
          select count(*) from app_private.clp_answers a
          where a.room_id=target_room.id and a.player_id=p.id
            and (not app_private.clp_is_quick(target_room.id) or a.question_key in ('dziesiec_tysiecy','poranek','wieczor'))
        ) < case when app_private.clp_is_quick(target_room.id) then 3 else 6 end
    )
  )) then$n$;
begin
  if position('interval ''45 seconds''' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, stare, ''))) / length(stare) <> 1 then
    raise exception 'advance_clp_phase_internal ma inną treść niż przy teście';
  end if;
  execute replace(d, stare, nowe);
end $mig$;

create or replace function app_private.clp_round2_prompt(p_key text)
returns text language sql immutable set search_path to '' as $$
  select case p_key
    when 'dziesiec_tysiecy' then 'Gdybyście dziś dostali 10 000 zł, co najwięcej osób w tym pokoju zrobiłoby najpierw?'
    when 'poranek' then 'Co najwięcej osób w tym pokoju robi najpierw po przebudzeniu?'
    when 'wieczor' then 'Jak większość osób w tym pokoju najchętniej spędza wolny wieczór?'
    else null
  end;
$$;

-- Błędne dopasowania w banku pytań („butelka” liczyła się jako „buty”).
create or replace function pg_temp.popraw(p_q text, p_k text, p_label text, p_stems jsonb) returns void language sql as $$
  update app_private.clp_bank_questions q
  set answers = (
    select jsonb_agg(
      case when a.elem->>'key' = p_k
        then a.elem || jsonb_build_object('label', coalesce(p_label, a.elem->>'label'), 'stems', p_stems)
        else a.elem end order by a.ord)
    from jsonb_array_elements(q.answers) with ordinality a(elem, ord)
  )
  where q.question_key = p_q;
$$;
select pg_temp.popraw('sylwester-01','a1',null,'["kurt","buty","butow","plaszcz"]');
select pg_temp.popraw('sylwester-01','a3','Szampana i kieliszków','["szampan","prosecc","butel","szklan","kielisz","kubk","toast"]');
select pg_temp.popraw('swieta-01','a1',null,'["slub","wesel","ozen","maz","dziewczyn","chlopak","narzecz","kogos"]');
select pg_temp.popraw('sylwester-12','a2',null,'["buty","butow","szpilk","bos"]');

revoke all on function app_private.clp_active_answerer(uuid,text,integer) from public, anon, authenticated;
revoke all on function app_private.clp_heartbeat_internal(text,uuid) from public, anon, authenticated;
revoke all on function public.clp_heartbeat(text,uuid) from public;
grant execute on function public.clp_heartbeat(text,uuid) to anon, authenticated, service_role;
