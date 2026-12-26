-- Filtr wulgaryzmów w nazwie gracza i opisie profilu. Baza: ggxfccvrswbnxfuavnht (konta).
-- Ta sama lista co w lib/name-filter.mjs.
create or replace function public.zagraj_text_clean(p_text text)
 returns boolean language sql immutable set search_path to '' as $$
  select p_text is null or not (
    regexp_replace(regexp_replace(
      translate(lower(p_text), 'ąćęłńóśźż0134@$5', 'acelnoszzoieaass'),
      '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g')
    ~ '(kurw|kurew|chuj|huj|pierdol|pierdal|jeb|pizd|cipa|cipk|cipe|cipsk|kutas|fiut|dziwk|skurw|cwel|ciota|pedal|sukinsyn|fuck|fuk|shit|bitch|cunt|nigg|whore|porn|hitler)'
  )
$$;
revoke all on function public.zagraj_text_clean(text) from public, anon;

create or replace function public.player_profiles_name_guard()
 returns trigger language plpgsql set search_path to '' as $$
begin
  if not public.zagraj_text_clean(new.display_name) then
    raise exception 'NAME_NOT_ALLOWED';
  end if;
  return new;
end $$;
drop trigger if exists player_profiles_name_guard on public.player_profiles;
create trigger player_profiles_name_guard
  before insert or update of display_name on public.player_profiles
  for each row execute function public.player_profiles_name_guard();

create or replace function public.zagraj_profile_bio_guard()
 returns trigger language plpgsql set search_path to '' as $$
begin
  if not public.zagraj_text_clean(new.mood_custom) or not public.zagraj_text_clean(new.about) then
    raise exception 'PROFILE_RUDE';
  end if;
  return new;
end $$;
drop trigger if exists zagraj_profile_bio_guard on public.zagraj_profile_bio;
create trigger zagraj_profile_bio_guard
  before insert or update of mood_custom, about on public.zagraj_profile_bio
  for each row execute function public.zagraj_profile_bio_guard();
