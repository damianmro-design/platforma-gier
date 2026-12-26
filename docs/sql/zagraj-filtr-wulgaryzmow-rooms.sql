-- Filtr wulgaryzmów w nazwach graczy w pokojach. Baza: glcjetxskjnlbeegirln (gry).
-- Ta sama lista co w lib/name-filter.mjs.
create or replace function app_private.zagraj_text_clean(p_text text)
 returns boolean language sql immutable set search_path to '' as $$
  select p_text is null or not (
    regexp_replace(regexp_replace(
      translate(lower(p_text), 'ąćęłńóśźż0134@$5', 'acelnoszzoieaass'),
      '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g')
    ~ '(kurw|kurew|chuj|huj|pierdol|pierdal|jeb|pizd|cipa|cipk|cipe|cipsk|kutas|fiut|dziwk|skurw|cwel|ciota|pedal|sukinsyn|fuck|fuk|shit|bitch|cunt|nigg|whore|porn|hitler)'
  )
$$;

create or replace function app_private.room_players_name_guard()
 returns trigger language plpgsql set search_path to '' as $$
begin
  if not app_private.zagraj_text_clean(new.display_name) then
    raise exception 'Name not allowed';
  end if;
  return new;
end $$;

drop trigger if exists room_players_name_guard on app_private.room_players;
create trigger room_players_name_guard
  before insert or update of display_name on app_private.room_players
  for each row execute function app_private.room_players_name_guard();
