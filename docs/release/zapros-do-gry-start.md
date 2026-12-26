# „Zaproś do gry”: plan startu

Każdy etap wymaga zgody właściciela. Nie zaczynać przed weekendem, świętem ani w godzinach wieczornych.
Bazy: **konta** = `ggxfccvrswbnxfuavnht`, **pokoje** = `glcjetxskjnlbeegirln`.

## 1. Kilka dni wcześniej, bez zmian dla graczy
1. Ustawić `privacyEffectiveDate` w `lib/legal-config.ts` i zatwierdzić nową treść polityki. Rozważyć zasady programu w regulaminie.
2. Scalić `feature/referral-program-v1` do `main`. Flagi pozostają wyłączone. Sprawdzić tworzenie pokoju w każdej grze i na telewizorze.
3. Scalić `zapros-do-gry-komunikaty` w repozytorium Polowania.
4. Dostosować testy `*-production-e2e`, jeśli tworzą pokoje kluczem publicznym: po kroku 3.2 przestaną działać.

## 2. Program bez blokady
1. Kopia obu baz (`scripts/backup-supabase.sh --run`) i sprawdzone odtworzenie, zgodnie z `backup-restore.md`.
2. Konta: `docs/sql/zagraj-referrals-consolidated-review.sql`.
3. Konta: policzyć, a potem nadać dostęp dotychczasowym graczom. **Nie używać `now()` jako granicy** — próba i właściwe naliczenie muszą mieć identyczną, zatwierdzoną datę oraz listę gier. Ustalić dzień startu według czasu Europe/Warsaw i zapisać jego początek jako jednoznaczny timestamp z przesunięciem UTC. Nie uruchamiać przy przyszłej dacie ani przed zatwierdzeniem.
   - Pobrać i zapisać uporządkowaną listę kwalifikujących się gier na moment startu:
     ```sql
     select array_agg(slug order by slug) from public.zagraj_catalog_games
     where public.zagraj_referral_game_eligible(published);
     ```
   - W poniższych poleceniach zastąpić placeholdery **rzeczywistymi zatwierdzonymi wartościami** (przykładowe nazwy zmiennych psql, nie gotowa migracja):
     ```sql
     -- Osobna próba bez nadawania uprawnień w psql:
     \set cutoff 'ZATWIERDZONY_TIMESTAMP_Z_OFFSETEM'
     \set slugs '{ZATWIERDZONE_SLUGI}'
     select public.zagraj_backfill_legacy_access(:'cutoff'::timestamptz, :'slugs'::text[], false);
     ```
   - Zatwierdzić wynik (liczbę **brakujących uprawnień**, nie liczbę graczy), datę i listę osobno. Przy ponowieniu zawsze stosować identyczne parametry. Jeśli katalog zmienił się od próby, zatrzymać procedurę i ponownie zweryfikować plan.
   - W osobnej sesji psql z `ON_ERROR_STOP=1`, ustawić te same `cutoff` i `slugs`, a następnie wykonać poniższą transakcję. Flagi nagród i blokady muszą pozostać wyłączone. Zapisać wszystkie trzy wyniki.
     ```sql
     begin isolation level repeatable read;
     select public.zagraj_backfill_legacy_access(:'cutoff'::timestamptz, :'slugs'::text[], false) as missing_before;
     -- Jeżeli wynik różni się od zatwierdzonego, ROLLBACK i powrót do weryfikacji.
     select public.zagraj_backfill_legacy_access(:'cutoff'::timestamptz, :'slugs'::text[], true) as inserted;
     select public.zagraj_backfill_legacy_access(:'cutoff'::timestamptz, :'slugs'::text[], false) as missing_after;
     -- COMMIT dopiero gdy inserted = missing_before, a missing_after = 0.
     -- W każdym innym przypadku ROLLBACK (także przy błędzie lub konflikcie transakcji).
     ```
   - Nie wykonywać dalszych kroków bez zatwierdzonego COMMIT. W razie przerwania nie zmieniać daty ani listy; najpierw sprawdzić, czy transakcja została zatwierdzona.
4. Konta: `update public.zagraj_game_access_policy set capture_enabled=true, rewards_enabled=true;`
5. Vercel: `ZAGRAJ_REFERRAL_CAPTURE_ENABLED`, `ZAGRAJ_REFERRAL_PANEL_ENABLED`, `ZAGRAJ_REFERRAL_ADMIN_ENABLED` = `1`, sprawdzić `ZAGRAJ_REWARD_SYNC_URL` i `ZAGRAJ_REWARD_SYNC_SERVICE_KEY`, wdrożyć ponownie.
6. Konta: `docs/sql/zagraj-referrals-schedule-review.sql` (nagrody co 5 minut).
7. Próba: dwa nowe konta z linku, jedno przez e-mail, drugie przez Google. Oba nagrodzone, `/admin/polecenia` bez ostrzeżeń.

Zostawić tak co najmniej na dzień.

## 3. Blokada
1. Vercel: przygotować `SUPABASE_ROOM_CREATE_SECRET_KEY` (klucz bazy pokojów), zweryfikować konfigurację; pozostawić dotychczasowy tryb do wykonania GRANT w kroku 3.2.
2. Pokoje: **nie wykonywać całego** `supabase/staged-restrict-room-creation-to-server.sql` naraz. Ten starszy plik łączy GRANT i REVOKE w jednej transakcji. Zastosować dopiero po osobnej zgodzie poniższe dwa etapy, zgodnie z [procedurą rozdzieloną](room-create-gateway.md#rozdzielona-aktywacja-dla-programu-poleceń): najpierw GRANT przy dotychczasowym trybie, potem tryb server-only i wdrożenie, test pokoju, dopiero potem REVOKE.
3. Konta: `docs/sql/zagraj-referrals-external-gate-review.sql` (Polowanie).
4. Konta: `update public.zagraj_game_access_policy set hosting_gate_enabled=true;`
5. Vercel: `ZAGRAJ_REFERRAL_HOST_GATE_ENABLED=1`, wdrożyć ponownie.
6. Próba: gość (3 gry i limit), nowe konto (wybór gry), konto sprzed startu (wszystko otwarte), telewizor, Polowanie, dołączanie kodem.

## Wycofanie, od najszybszego
- Blokada wszędzie: `update public.zagraj_game_access_policy set hosting_gate_enabled=false;` Działa od razu, bez wdrożenia, także w Polowaniu.
- Nagrody: `update public.zagraj_game_access_policy set rewards_enabled=false;` Polecenia czekają, nic nie przepada.
- Harmonogram: `select cron.unschedule('zagraj-referral-rewards');`
- Trigger Polowania: `drop trigger zagraj_gate_polowanie_host on public.games;`
- Rejestracja: błąd programu nie blokuje kont. W razie potrzeby `drop trigger zagraj_capture_signup_referral on auth.users;`
- Nie usuwać tabel ani wpisów w rejestrach nagród.

## Pierwsze dni
Codziennie `/admin/polecenia`: nieudane rozliczenia, ostrzeżenia, liczba oczekujących na e-mail i sekcja Monitoring programu. Harmonogram: `cron.job_run_details`.
- W pierwszym dniu bez blokady: sprawdzić, czy nowe, potwierdzone polecenia otrzymują nagrody; przy kolejce ponad 1 h sprawdzić wykonania harmonogramu i przyczyny błędów, nie włączać blokady przed wyjaśnieniem.
- Obserwować liczbę poleceń i nagród w ostatnich 24 h oraz maksimum nowych poleceń jednego gracza. Wysoka wartość nie jest dowodem oszustwa i nie skutkuje automatyczną blokadą.
- Porównywać odrzucone aliasy w kolejnych odczytach; liczba jest zbiorcza i obejmuje aktualnie istniejące rekordy, nie pełną historię usuniętych kont.
- Jeśli rozliczenie nie działa, nie ponawiać w pętli. Skorzystać z istniejącego ręcznego ponowienia z uzasadnieniem po zweryfikowaniu przyczyny.
