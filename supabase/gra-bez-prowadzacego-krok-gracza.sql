-- Gry bez prowadzącego: gdy telefon twórcy pokoju zgaśnie, następny etap może
-- uruchomić telefon dowolnego gracza z tego pokoju. Do tego wynik grupy
-- w Apartamencie 214 na telefonach (bez wspólnego ekranu).
-- Nie zmienia tabel ani istniejących funkcji. Cofnięcie: drop dwóch funkcji public.* i dwóch *_internal.

create or replace function app_private.auto_step_as_player_internal(
  p_code text, p_player_token uuid, p_action text, p_expected_phase text
)
returns text language plpgsql security definer set search_path to '' as $$
declare
  r app_private.platform_rooms%rowtype;
begin
  -- Blokada wiersza pokoju: dwa telefony naraz nie przeskoczą dwóch etapów.
  select * into r
  from app_private.platform_rooms
  where code = upper(trim(p_code)) and status = 'active' and expires_at > now()
  limit 1
  for update;
  if r.id is null then return null; end if;

  if p_player_token is null or not exists (
    select 1 from app_private.room_players p
    where p.room_id = r.id and p.player_token = p_player_token
  ) then
    raise exception 'Player not found';
  end if;

  -- Ktoś już przeszedł dalej: nic nie robimy.
  if coalesce(r.game_phase, '') <> coalesce(p_expected_phase, '') then
    return r.game_phase;
  end if;

  if r.game_slug = 'co-ludzie-powiedza' and public.get_clp_play_mode(r.code) = 'auto' then
    return case p_action
      when 'advance' then
        case when coalesce(r.game_phase, '') in ('', 'poznajmy_tlum')
          then app_private.advance_clp_phase_internal(r.code, r.host_token) end
      when 'round1Next' then app_private.next_clp_round1_question_internal(r.code, r.host_token)
      when 'round2Next' then app_private.next_clp_round2_question_internal(r.code, r.host_token)
      when 'round3Next' then app_private.next_clp_round3_question_internal(r.code, r.host_token)
      when 'round4Next' then app_private.next_clp_round4_question_internal(r.code, r.host_token)
      when 'round5Next' then app_private.next_clp_round5_question_internal(r.code, r.host_token)
      when 'round6Next' then app_private.next_clp_round6_question_internal(r.code, r.host_token)
      when 'round7Next' then app_private.next_clp_round7_question_internal(r.code, r.host_token)
      when 'finalNext' then app_private.next_clp_final_question_internal(r.code, r.host_token)
    end;
  end if;

  if r.game_slug = 'pod-przykrywka' and p_action = 'advance'
    and app_private.get_pp_room_mode_internal(r.code) = 'auto' then
    return app_private.advance_pp_phase_internal(r.code, r.host_token);
  end if;

  -- Pominięcie osoby, która wypadła (baza sama sprawdza, czy jest offline).
  if r.game_slug = 'pod-przykrywka' and p_action like 'skip:%'
    and app_private.get_pp_room_mode_internal(r.code) = 'auto' then
    perform app_private.skip_pp_player_internal(r.code, r.host_token, substr(p_action, 6)::uuid);
    return r.game_phase;
  end if;

  if r.game_slug = 'akta-nocy' and exists (
    select 1 from app_private.akta_nocy_room_config c
    where c.room_id = r.id and c.case_key = 'apartament-214' and c.play_mode = 'auto'
  ) then
    return case p_action
      when 'advance' then app_private.advance_akta_nocy_phase_internal(r.code, r.host_token)
      when 'revealEvidenceA' then app_private.reveal_akta_nocy_evidence_a_internal(r.code, r.host_token)
      when 'revealEvidenceB' then app_private.reveal_akta_nocy_evidence_b_internal(r.code, r.host_token)
    end;
  end if;

  raise exception 'Not auto mode';
end $$;

create or replace function public.auto_step_as_player(
  p_code text, p_player_token uuid, p_action text, p_expected_phase text
)
returns text language sql security definer set search_path to '' as $$
  select app_private.auto_step_as_player_internal(p_code, p_player_token, p_action, p_expected_phase);
$$;

-- Głosy z aktu oskarżenia dopiero po ujawnieniu sprawcy i tylko dla graczy z tego pokoju.
create or replace function app_private.get_akta_nocy_accused_as_player_internal(p_code text, p_player_token uuid)
returns table(player_id uuid, suspect_player_id uuid)
language sql stable security definer set search_path to '' as $$
  select a.player_id, a.suspect_player_id
  from app_private.platform_rooms r
  join app_private.akta_nocy_accusations a on a.room_id = r.id
  where r.code = upper(trim(p_code))
    and r.game_slug = 'akta-nocy'
    and r.status = 'active'
    and r.expires_at > now()
    and r.game_phase in ('ujawnienie_3', 'ujawnienie_4')
    and exists (
      select 1 from app_private.room_players p
      where p.room_id = r.id and p.player_token = p_player_token
    );
$$;

create or replace function public.get_akta_nocy_accused_as_player(p_code text, p_player_token uuid)
returns table(player_id uuid, suspect_player_id uuid)
language sql stable security definer set search_path to '' as $$
  select * from app_private.get_akta_nocy_accused_as_player_internal(p_code, p_player_token);
$$;

revoke all on function app_private.auto_step_as_player_internal(text,uuid,text,text) from public, anon, authenticated;
revoke all on function app_private.get_akta_nocy_accused_as_player_internal(text,uuid) from public, anon, authenticated;
revoke all on function public.auto_step_as_player(text,uuid,text,text) from public;
revoke all on function public.get_akta_nocy_accused_as_player(text,uuid) from public;
grant execute on function public.auto_step_as_player(text,uuid,text,text) to anon, authenticated, service_role;
grant execute on function public.get_akta_nocy_accused_as_player(text,uuid) to anon, authenticated, service_role;
