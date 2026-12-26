# HANDOFF: program poleceń zaGRAj

Aktualizacja: 26.12.2026. Gałąź: `feature/referral-program-v1`. Ostatni commit: `git log -1`.
Nic nie jest wdrożone: migracja nieuruchomiona, wszystkie flagi wyłączone, `main` nietknięty.

## Aktualny etap
A (audyt) i B (panel administratora, tylko odczyt) gotowe. C (rozliczanie) gotowe w kodzie i testach, bez harmonogramu. D (zewnętrzne silniki) rozpoznane. Dalej: decyzje właściciela i etap F.

## Zrobione 26.12.2026
- Scalony `main` do gałęzi (22 commity). Nowe formularze Akt Nocy i Co Wy na to? też przekazują sesję gospodarza.
- Naprawiony bloker SQL: w Supabase `service_role` nie ma SELECT na `auth.users`. Funkcje, które go czytają, są teraz SECURITY DEFINER z EXECUTE tylko dla `service_role`.
- Fixture testowe odwzorowuje prawdziwe uprawnienia centralnej bazy (właściciel bez superusera, domyślne granty, rola auth).
- Gry ukryte w katalogu nie liczą się do Kluczy ani kolekcji. Gry startowe muszą być 3 różnymi, widocznymi grami.
- Trigger rejestracji nie może zablokować założenia konta. Cookie trzyma do 3 kodów, baza wybiera pierwszy istniejący.
- Worker zapisuje powód niepowodzenia (`reward_last_error`).
- `zagraj_check_host_access` zwraca `gate_disabled`, a panel pokazuje rozjazd flag aplikacji i bazy.
- Panel `/admin/polecenia` (tylko właściciel, bez danych osobowych) i kafel w `/admin`.
- Telewizor: osobne komunikaty dla braku logowania i zablokowanej gry. Rewanż po finale nie wymaga ponownej kontroli.
- Panel gracza: czytelne błędy odblokowania, odświeżenie po zmianie konta w innej karcie.
- Zbiorczą migrację generuje `node scripts/build-referral-sql.mjs`; test pilnuje zgodności.

## Testy
- `npm run test:beta`, `npm run build`: jak w CI.
- SQL: `bash scripts/referral-sql-check.sh` na pustej lokalnej bazie (PGHOST=127.0.0.1). Obejmuje role, retry i backoff, 8 prób, awarie, legacy, usuwanie kont, bramkę Polowania i równoległe połączenia.
- Przeglądarka z podstawionym API: panel administratora 375 i 1280 px, panel gracza 375/390/430 px, komunikat TV.
- Niesprawdzone: prawdziwa rejestracja z e-mailem, prawdziwy Supabase Auth, tworzenie pokojów z włączoną blokadą, fizyczny telewizor.

## Zewnętrzne silniki
- Polowanie na Milionera: gry powstają insertem do `public.games` w tej samej centralnej bazie. Gotowy, niewdrożony trigger: `docs/sql/zagraj-referrals-external-gate-review.sql`. Silnik musi jeszcze obsłużyć błędy `ZAGRAJ_HOST_*`; dziś zakłada też gry kontem anonimowym. Zmiany w tamtym repozytorium niezaczęte.
- Zasięg: cała gra działa w przeglądarce, serwer nie bierze udziału w starcie. Blokady nie da się egzekwować bez przebudowy. Rekomendacja: Zasięg jako gra startowa.

## Harmonogram
Rekomendacja: `pg_cron`, który już działa w centralnej bazie (`docs/sql/zagraj-referrals-schedule-review.sql`). Endpoint `/api/internal/referrals/process` staje się wtedy zapasowy.

## Otwarte problemy
1. Blokada wymaga konta także dla gier startowych. Goście i telewizor bez logowania nie założą żadnej gry.
2. Usunięcie poleconego konta i ponowna rejestracja tym samym adresem daje drugą nagrodę. Brak też limitu dla wielu adresów jednej osoby.
3. Gracz z pełnym dostępem (legacy) nigdy nie dostanie Klucza, tylko Żetony.
4. Przekształcenie konta anonimowego w stałe nie jest poleceniem (brak INSERT do `auth.users`).
5. Okres 30 dni wynika tylko z cookie i liczy się od ostatniego dopisanego kodu.
6. Tworzenie pokojów w bazie platformy jest nadal publiczne. Blokada działa dopiero z `supabase/staged-restrict-room-creation-to-server.sql` i trybem `server-only`.
7. Brak ręcznego ponowienia rozliczenia, cofania nagrody, odznak, XP, rankingu i analityki kliknięć.

## Decyzje właściciela
Niezatwierdzone: 3 gry startowe, czy goście mogą zakładać gry startowe bez konta, nazwa, kwalifikacja (propozycja: potwierdzony e-mail), Żetony (propozycja: 100), data graniczna i gry dla dotychczasowych kont, okres atrybucji, nagroda dla poleconego.

## Następne zadania
1. Po decyzji o gościach: dopasować `zagraj_check_host_access` i `lib/referral-host-access.ts`.
2. Ręczne ponowienie rozliczenia z uzasadnieniem i wpisem w `zagraj_admin_audit`.
3. Obsługa `ZAGRAJ_HOST_*` w repozytorium Polowania.
4. Odizolowane środowisko Supabase i pełna ścieżka: link, rejestracja, e-mail, Klucz, odblokowanie.

## Kolejność aktywacji (po zgodzie)
Kopia → migracja → konfiguracja gier startowych → dry run i nadanie uprawnień legacy (wymaga wyłączonych nagród i blokady) → przyjmowanie poleceń → panel → nagrody i harmonogram → tryb `server-only` → trigger Polowania → blokada w bazie, potem w aplikacji.

## Wznowienie pracy
Przeczytaj ten plik, sprawdź `git fetch && git log -5 origin/feature/referral-program-v1` i CI. SQL zmieniaj w plikach źródłowych, potem uruchom generator i testy.
