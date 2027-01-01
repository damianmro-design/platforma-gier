-- Tylko lokalna, pusta baza testowa. Uproszczone tabele i funkcje z tym samym odczytem hasła co produkcja.
\set ON_ERROR_STOP on
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role; end if;
end $$;
create schema app_private;
create table app_private.platform_rooms(id uuid primary key default gen_random_uuid(), code text not null, game_slug text not null, status text not null default 'lobby', expires_at timestamptz not null default now()+interval '12 hours', host_token uuid not null default gen_random_uuid());
create table app_private.zh_content_puzzles(version_id bigint not null, puzzle_key text not null, category text not null, phrase text not null, difficulty integer not null, primary key(version_id,puzzle_key));
create table app_private.zh_game_state(room_id uuid primary key, puzzle_keys text[] not null, puzzle_index integer not null default 0, content_version_id bigint not null);
insert into app_private.zh_content_puzzles select 1,'k'||n,'BANK','HASŁO Z BANKU '||n,1 from generate_series(1,6) n;

do $make$
declare fn text;
begin
  foreach fn in array array['get_zh_state_internal(p_code text)','submit_zh_letter_internal(p_code text, p_token uuid, p_value text)','submit_zh_vowel_internal(p_code text, p_token uuid, p_value text)','submit_zh_solve_internal(p_code text, p_token uuid, p_value text)'] loop
    execute 'create function app_private.'||fn||$def$ returns jsonb language plpgsql stable security definer set search_path to 'app_private','pg_temp' as $f$
declare
  target_room app_private.platform_rooms%rowtype;
  s app_private.zh_game_state%rowtype;
  q app_private.zh_content_puzzles%rowtype;
begin
  select * into target_room from app_private.platform_rooms where code = p_code;
  select * into s from app_private.zh_game_state where room_id = target_room.id;

  select * into q
  from app_private.zh_content_puzzles
  where version_id = s.content_version_id
    and puzzle_key = s.puzzle_keys[s.puzzle_index + 1];
  if q.puzzle_key is null then raise exception 'ZH_PINNED_PUZZLE_MISSING' using errcode='22023'; end if;
  return jsonb_build_object('category',q.category,'phrase',q.phrase,'difficulty',q.difficulty);
end;
$f$$def$;
  end loop;
end $make$;

\ir ../zh-wlasne-hasla.sql
\ir ../zh-wlasne-hasla.sql
\ir ../tylko-my-paczki.sql

insert into app_private.platform_rooms(id,code,game_slug,host_token) values
  ('00000000-0000-0000-0000-0000000000a1','WLASNE','zakrecone-haslo','00000000-0000-0000-0000-0000000000b1'),
  ('00000000-0000-0000-0000-0000000000a2','ZWYKLY','zakrecone-haslo','00000000-0000-0000-0000-0000000000b2'),
  ('00000000-0000-0000-0000-0000000000a3','STARY1','zakrecone-haslo','00000000-0000-0000-0000-0000000000b3'),
  ('00000000-0000-0000-0000-0000000000a4','PARA22','tylko-my','00000000-0000-0000-0000-0000000000b4');
insert into app_private.zh_game_state select id,array['k1','k2','k3','k4','k5','k6'],0,1 from app_private.platform_rooms where game_slug='zakrecone-haslo';

set role anon;
do $$
declare h1 uuid := '00000000-0000-0000-0000-0000000000b1'; h4 uuid := '00000000-0000-0000-0000-0000000000b4';
begin
  assert public.configure_zh_room_phrases('STARY1','00000000-0000-0000-0000-0000000000b3','O NAS',array['STARE HASŁO']);
  assert not public.configure_zh_room_phrases('WLASNE',h4,'O NAS',array['KASIA I TOMEK']), 'zły token';
  assert not public.configure_zh_room_phrases('WLASNE',h1,'O NAS',array['VIVA KASIA']), 'litera spoza planszy';
  assert not public.configure_zh_room_phrases('WLASNE',h1,'O NAS',array['ABC']), 'za krótkie';
  assert not public.configure_zh_room_phrases('WLASNE',h1,'O NAS',array['<B>KASIA</B>']), 'znaki specjalne';
  assert not public.configure_zh_room_phrases('WLASNE',h1,'O NAS',array['KASIA',null]), 'null';
  assert not public.configure_zh_room_phrases('WLASNE',h1,'O NAS',array_fill('KASIA'::text,array[7])), 'za dużo';
  assert not public.configure_zh_room_phrases('WLASNE',h1,'O NAS','{}'), 'puste';
  assert public.configure_zh_room_phrases('wlasne',h1,'30 urodziny',array['KASIA ZAWSZE SIĘ SPÓŹNIA','WAKACJE 2026, MIELNO!']);
  assert public.get_tm_room_pack('PARA22')='klasyczna' and public.get_tm_room_pack('NIEMA1')='klasyczna';
  assert not public.configure_tm_room('PARA22',h1,'walentynki'), 'zły token';
  assert not public.configure_tm_room('PARA22',h4,'inna'), 'zła paczka';
  assert public.configure_tm_room('PARA22',h4,'walentynki');
  assert public.get_tm_room_pack('para22')='walentynki';
end $$;
reset role;

do $$
declare fn text; r jsonb;
begin
  foreach fn in array array['get_zh_state_internal($1)','submit_zh_letter_internal($1,null,null)','submit_zh_vowel_internal($1,null,null)','submit_zh_solve_internal($1,null,null)'] loop
    update app_private.zh_game_state set puzzle_index=0;
    execute 'select app_private.'||fn into r using 'WLASNE';
    assert r->>'phrase'='KASIA ZAWSZE SIĘ SPÓŹNIA' and r->>'category'='30 URODZINY', fn;
    execute 'select app_private.'||fn into r using 'ZWYKLY';
    assert r->>'phrase'='HASŁO Z BANKU 1' and r->>'category'='BANK', fn;
    update app_private.zh_game_state set puzzle_index=2;
    execute 'select app_private.'||fn into r using 'WLASNE';
    assert r->>'phrase'='HASŁO Z BANKU 3', 'brakująca runda ma być z banku';
  end loop;
  update app_private.platform_rooms set expires_at=now()-interval '1 minute' where code='STARY1';
  assert public.configure_zh_room_phrases('WLASNE','00000000-0000-0000-0000-0000000000b1','O NAS',array['NOWE HASŁO']);
  assert (select count(*) from app_private.zh_room_phrases)=1, 'sprzątanie i nadpisanie';
  update app_private.platform_rooms set status='active';
  assert not public.configure_zh_room_phrases('WLASNE','00000000-0000-0000-0000-0000000000b1','O NAS',array['W TRAKCIE GRY']);
  assert not public.configure_tm_room('PARA22','00000000-0000-0000-0000-0000000000b4','klasyczna');
  assert not has_table_privilege('anon','app_private.zh_room_phrases','select') and not has_table_privilege('authenticated','app_private.tm_room_config','select');
end $$;
select 'ok: własne hasła i paczki' as wynik;
