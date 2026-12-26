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
3. Konta: policzyć, a potem nadać dostęp dotychczasowym graczom:
   ```sql
   select public.zagraj_backfill_legacy_access(now(), (select array_agg(slug) from public.zagraj_catalog_games where public.zagraj_referral_game_eligible(published)));
   -- wynik = liczba kont x liczba gier; dopiero wtedy to samo z trzecim argumentem true
   ```
4. Konta: `update public.zagraj_game_access_policy set capture_enabled=true, rewards_enabled=true;`
5. Vercel: `ZAGRAJ_REFERRAL_CAPTURE_ENABLED`, `ZAGRAJ_REFERRAL_PANEL_ENABLED`, `ZAGRAJ_REFERRAL_ADMIN_ENABLED` = `1`, sprawdzić `ZAGRAJ_REWARD_SYNC_URL` i `ZAGRAJ_REWARD_SYNC_SERVICE_KEY`, wdrożyć ponownie.
6. Konta: `docs/sql/zagraj-referrals-schedule-review.sql` (nagrody co 5 minut).
7. Próba: dwa nowe konta z linku, jedno przez e-mail, drugie przez Google. Oba nagrodzone, `/admin/polecenia` bez ostrzeżeń.

Zostawić tak co najmniej na dzień.

## 3. Blokada
1. Vercel: `SUPABASE_ROOM_CREATE_SECRET_KEY` (klucz bazy pokojów) i `ZAGRAJ_ROOM_CREATION_MODE=server-only`.
2. Pokoje: `supabase/staged-restrict-room-creation-to-server.sql`, zgodnie z `room-create-gateway.md`. Najpierw pierwsza transakcyjna część (GRANT), wdrożenie, test pokoju, dopiero potem REVOKE.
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
Codziennie `/admin/polecenia`: nieudane rozliczenia, ostrzeżenia, liczba oczekujących na e-mail. Harmonogram: `cron.job_run_details`.
