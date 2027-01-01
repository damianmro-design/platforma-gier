-- Zakręcone Hasło: własne hasła ekipy w jednym pokoju.
-- Baza pokoi (glcjetxskjnlbeegirln). Uruchamiać dopiero po zgodzie właściciela, PRZED publikacją strony.
-- Zgodne wstecz: pokój bez własnych haseł gra jak dotąd. Losowanie rund się nie zmienia,
-- własne hasło tylko zastępuje wylosowane w danej rundzie, więc brakujące rundy są z banku.
begin;
-- Nie ustawiaj się w kolejce przed graczami: gdy tabela jest zajęta, przerwij i spróbuj później.
set local lock_timeout = '1s';

create table if not exists app_private.zh_room_phrases(
  room_id uuid not null references app_private.platform_rooms(id) on delete cascade,
  round_index integer not null check (round_index between 0 and 5),
  category text not null check (char_length(btrim(category)) between 1 and 24),
  phrase text not null check (char_length(phrase) between 4 and 44),
  primary key (room_id, round_index)
);
alter table app_private.zh_room_phrases enable row level security;
revoke all on app_private.zh_room_phrases from public, anon, authenticated;

create or replace function app_private.configure_zh_room_phrases_internal(p_code text, p_host_token uuid, p_topic text, p_phrases text[])
returns boolean language plpgsql security definer set search_path to '' as $$
declare
  target_id uuid;
  topic text := upper(btrim(coalesce(p_topic,'')));
begin
  if p_phrases is null or array_ndims(p_phrases) is distinct from 1 or cardinality(p_phrases) not between 1 and 6
     or char_length(topic) not between 1 and 24 then return false; end if;
  -- Q, V i X nie ma na planszy, więc takie hasło byłoby nie do odsłonięcia.
  if exists (
    select 1 from unnest(p_phrases) x(phrase)
    where phrase is null or char_length(phrase) > 44
      or phrase !~ '^[A-PR-UWYZĄĆĘŁŃÓŚŹŻ0-9 ,.!?-]+$'
      or char_length(regexp_replace(phrase,'[^A-PR-UWYZĄĆĘŁŃÓŚŹŻ]','','g')) < 4
  ) then return false; end if;

  select id into target_id from app_private.platform_rooms
  where code=upper(btrim(p_code)) and host_token=p_host_token and game_slug='zakrecone-haslo'
    and status='lobby' and expires_at>now();
  if target_id is null then return false; end if;

  -- Hasła bywają osobiste, a pokoje zostają w bazie. Sprzątamy je po wygaśnięciu pokoju.
  delete from app_private.zh_room_phrases h using app_private.platform_rooms r
  where r.id=h.room_id and (r.expires_at<=now() or r.id=target_id);

  insert into app_private.zh_room_phrases(room_id,round_index,category,phrase)
  select target_id, x.n-1, topic, x.phrase from unnest(p_phrases) with ordinality x(phrase,n);
  return true;
end;
$$;
revoke all on function app_private.configure_zh_room_phrases_internal(text,uuid,text,text[]) from public, anon, authenticated;

create or replace function public.configure_zh_room_phrases(p_code text, p_host_token uuid, p_topic text, p_phrases text[])
returns boolean language sql security definer set search_path to '' as $$
  select app_private.configure_zh_room_phrases_internal(p_code,p_host_token,p_topic,p_phrases);
$$;
revoke all on function public.configure_zh_room_phrases(text,uuid,text,text[]) from public;
grant execute on function public.configure_zh_room_phrases(text,uuid,text,text[]) to anon, authenticated, service_role;

-- Hasło rundy: własne, a gdy go nie ma, przypięte hasło z banku.
create or replace function app_private.zh_round_puzzle(p_room_id uuid, p_round_index integer, p_version_id bigint, p_puzzle_key text)
returns setof app_private.zh_content_puzzles language sql stable set search_path to '' as $$
  select p.version_id, p.puzzle_key, coalesce(h.category,p.category), coalesce(h.phrase,p.phrase), p.difficulty
  from app_private.zh_content_puzzles p
  left join app_private.zh_room_phrases h on h.room_id=p_room_id and h.round_index=p_round_index
  where p.version_id=p_version_id and p.puzzle_key=p_puzzle_key;
$$;
revoke all on function app_private.zh_round_puzzle(uuid,integer,bigint,text) from public, anon, authenticated;

-- W czterech funkcjach silnika zmienia się wyłącznie odczyt hasła. Gdy ich treść jest inna niż oczekiwana, przerywamy.
do $patch$
declare
  fn regprocedure;
  def text;
  old_read constant text := $q$  from app_private.zh_content_puzzles
  where version_id = s.content_version_id
    and puzzle_key = s.puzzle_keys[s.puzzle_index + 1];$q$;
  new_read constant text := $q$  from app_private.zh_round_puzzle(s.room_id, s.puzzle_index, s.content_version_id, s.puzzle_keys[s.puzzle_index + 1]);$q$;
begin
  foreach fn in array array[
    'app_private.get_zh_state_internal(text)'::regprocedure,
    'app_private.submit_zh_letter_internal(text,uuid,text)'::regprocedure,
    'app_private.submit_zh_vowel_internal(text,uuid,text)'::regprocedure,
    'app_private.submit_zh_solve_internal(text,uuid,text)'::regprocedure
  ] loop
    def := pg_get_functiondef(fn);
    if position('zh_round_puzzle' in def) > 0 then continue; end if;
    if (char_length(def)-char_length(replace(def,old_read,'')))/char_length(old_read) <> 1 then
      raise exception 'Nieoczekiwana treść funkcji %', fn;
    end if;
    execute replace(def,old_read,new_read);
  end loop;
end;
$patch$;

commit;
