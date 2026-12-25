-- Zasięg da się grać od 2 osób, a karta gry na stronie pokazywała 4–20.
-- Uruchom w bazie logowania zaGRAj (tej, w której jest zagraj_catalog_games).
-- Zmienia tylko kartę Zasięgu. Można uruchomić drugi raz: wtedy nic nie robi.
with zmiana as (
  update public.zagraj_catalog_games
  set published = published || '{"players":"2–20 graczy","minPlayers":2}'::jsonb,
      draft = case when draft is null then null
                   else draft || '{"players":"2–20 graczy","minPlayers":2}'::jsonb end,
      engine_min_players = 2,
      revision = revision + 1,
      published_at = now(),
      updated_at = now()
  where slug = 'floor-party'
    and (published->>'minPlayers' is distinct from '2' or engine_min_players <> 2)
  returning slug, revision, published
)
insert into public.zagraj_catalog_history(slug, revision, payload, published_by)
select slug, revision, published, null from zmiana;

-- Wynik do sprawdzenia: powinno być 2–20 graczy.
select published->>'title' as gra, published->>'players' as gracze
from public.zagraj_catalog_games
where slug = 'floor-party';
