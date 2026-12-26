# HANDOFF: program poleceń zaGRAj

Aktualizacja: 26.12.2026. Gałąź: `feature/referral-program-v1`. Ostatni commit: `git log -1`.
Nic nie jest wdrożone: migracja nieuruchomiona, wszystkie flagi wyłączone, `main` nietknięty.

## Aktualny etap
A (audyt) i B (panel administratora) gotowe. C (rozliczanie) gotowe w kodzie i testach, bez harmonogramu. D (zewnętrzne silniki) rozpoznane. E: synchronizacja z `main` do fd8d5109, kompilacja i testy izolowane zaliczone. F: właściciel zaliczył 6 testów panelu gracza na fizycznym iPhonie w izolowanym podglądzie. Dalej: decyzje właściciela i etapowe przygotowanie do startu; bez zgody żadnych zmian produkcyjnych.

## Zasady zatwierdzone przez właściciela (26.12.2026)
- Gość bez konta: 3 rozgrywki w dowolne gry. Dołączanie do cudzej gry zawsze bez limitu.
- Konto z potwierdzonym e-mailem: gracz sam wybiera 3 dowolne gry i gra w nie bez limitu. Nie ma stałych gier startowych.
- Dalej 1 skuteczne polecenie (nowe konto z potwierdzonym e-mailem) = 1 Klucz; gdy Klucz nic już nie odblokuje, 100 Żetonów.
- Zasięg jest zawsze dostępny dla wszystkich i nie zajmuje miejsca (`open_slugs`).
- Nazwa programu: „Zaproś do gry”.
- Każde konto założone przed dniem startu zachowuje wszystkie gry z katalogu w dniu startu. Za polecenia dostaje Żetony, a przy nowych grach Klucze (bez 3 darmowych miejsc).
- Liczby są w `zagraj_game_access_policy` (`guest_plays`, `starter_slots`, `overflow_tokens`), nie w kodzie.

Przyjęte szczegóły, do zmiany jednym słowem: wybór gry wymaga potwierdzenia i jest trwały; pokój, który nie wystartował, nie zabiera gościowi rozgrywki; rewanż w tej samej sesji też nie.

## Zrobione 26.12.2026
- Powyższe zasady w SQL, przy tworzeniu pokojów, w TV, panelu gracza, na stronie głównej i w panelu administratora.
- Rejestracja przez Google: `/auth/finish` wywołuje `/api/account/referral-claim`, a baza przypisuje polecenie tylko świeżemu kontu Google (do 10 minut).
- Ręczne ponowienie rozliczenia w `/admin/polecenia`: właściciel, weryfikacja dwuetapowa, powód, wpis w `zagraj_admin_audit`.
- „Graj na tym komputerze” w Zakręconym Haśle (nowe w `main`) podlega tym samym zasadom.
- Panel gracza: przycisk logowania z powrotem do wybranej gry i link „Zagraj” przy odblokowanych grach.
- Drugie konto tej samej skrzynki (wielkość liter, `+dopisek`, kropki w Gmailu) nie daje nagrody. Gdy oba konta potwierdzono przed rozliczeniem, pierwszeństwo ma wcześniejsze potwierdzenie (remis: utworzenie i id), a już nagrodzona skrzynka oraz skrzynka polecającego zawsze wykluczają nową nagrodę. Bez zapisu dodatkowych adresów lub skrótów.
- Rozliczanie automatyczne, pojedyncze i ręczne korzystają z tej samej blokady transakcyjnej *przed* zablokowaniem wiersza polecenia. Poprawka eliminuje wykryty w izolowanym teście konflikt między workerem a pojedynczym rozliczeniem. [CI SQL #51984379816](https://github.com/damianmro-design/platforma-gier/actions/runs/51984379816) zaliczył regresję, w tym 2 równoległe aliasy u różnych polecających. Przepustowość sprawdzić w monitoringu po ewentualnej aktywacji; rozliczenia są świadomie szeregowe.
- Komunikat o błędzie pokoju pokazuje się też wtedy, gdy akcja wraca na tę samą stronę (wcześniej znikał), i ma przycisk z następnym krokiem.
- Scalony `main` do gałęzi (22 commity). Nowe formularze Akt Nocy i Co Wy na to? też przekazują sesję gospodarza.
- Naprawiony bloker SQL: w Supabase `service_role` nie ma SELECT na `auth.users`. Funkcje, które go czytają, są teraz SECURITY DEFINER z EXECUTE tylko dla `service_role`.
- Fixture testowe odwzorowuje prawdziwe uprawnienia centralnej bazy (właściciel bez superusera, domyślne granty, rola auth).
- Gry ukryte w katalogu nie liczą się do Kluczy ani kolekcji. Lista gier poza programem (`open_slugs`) musi zawierać widoczne gry.
- Trigger rejestracji nie może zablokować założenia konta. Cookie trzyma do 3 kodów, baza wybiera pierwszy istniejący.
- Worker zapisuje powód niepowodzenia (`reward_last_error`).
- `zagraj_check_host_access` zwraca `gate_disabled`, a panel pokazuje rozjazd flag aplikacji i bazy.
- Panel `/admin/polecenia` (tylko właściciel, bez danych osobowych) i kafel w `/admin`.
- Telewizor: osobne komunikaty dla braku logowania i zablokowanej gry. Rewanż po finale nie wymaga ponownej kontroli.
- Panel gracza: czytelne błędy odblokowania, odświeżenie po zmianie konta w innej karcie.
- Zbiorczą migrację generuje `node scripts/build-referral-sql.mjs`; test pilnuje zgodności.

## Testy
- 26.12.2026: właściciel potwierdził 6/6 testów na fizycznym iPhonie: kopiowanie linku, natywne udostępnianie iOS, wyświetlenie QR, wybór i potwierdzenie 3 gier, użycie 1 Klucza oraz oznaczenie nagrody jako przeczytanej. Podgląd statyczny z fikcyjnym stanem, bez API, Auth i bazy; [commit podglądu](https://github.com/damianmro-design/platforma-gier/commit/dd218681c9dd4a6483b26bd1e75280ab99b6a6d8). Nie scalać gałęzi `preview-referral-iphone-20261226`. Nie potwierdzono skanowania QR drugim urządzeniem, logowania Google, prawdziwego panelu administratora ani produkcyjnego rozliczenia.
- Synchronizacja z `main`: 46 commitów, 87 zmienionych/nowych plików po stronie main, 10 plików wspólnych scalonych bez konfliktów, wszystkie pliki gałęzi zachowane. [Commit integracyjny 4971405](https://github.com/damianmro-design/platforma-gier/commit/4971405e675f5f230023680d0c780686d09261f2). [Build](https://github.com/damianmro-design/platforma-gier/actions/runs/51986170108) i [test UI](https://github.com/damianmro-design/platforma-gier/actions/runs/51986169914) zaliczone po synchronizacji.
- Test poprzedniego zabezpieczenia z prawdziwym Supabase Auth [CI #51984379784](https://github.com/damianmro-design/platforma-gier/actions/runs/51984379784) zaliczony.
- Monitoring zbiorczy w `/admin/polecenia`: nowe polecenia, aktywni polecający, maksimum na jednego polecającego i nagrody w ostatnich 24 h, odrzucone aliasy oraz potwierdzone polecenia czekające dłużej niż godzinę. Nie oznacza automatycznie nadużycia, nie zapisuje dodatkowych danych i nie blokuje kont. Test SQL [#51985457584](https://github.com/damianmro-design/platforma-gier/actions/runs/51985457584) zaliczony.
- `npm run test:beta`, `npm run build`: jak w CI.
- SQL: `bash scripts/referral-sql-check.sh` na pustej lokalnej bazie (PGHOST=127.0.0.1). Obejmuje role, retry i backoff, 8 prób, awarie, legacy, usuwanie kont, bramkę Polowania i równoległe połączenia.
- Przeglądarka z podstawionym API: panel administratora 375 i 1280 px, panel gracza 375/390/430 px, komunikat TV.
- Powtarzalny test `scripts/integration/referral-browser.mjs` w `.github/workflows/referral-browser.yml`: [CI #51983671058 – sukces](https://github.com/damianmro-design/platforma-gier/actions/runs/51983671058). Fikcyjne sesje, lokalny Next, blokada zewnętrznych żądań w przeglądarce. Administrator: 375/390/430/1280 px, wyłączenie i ponowne włączenie flagi, zmiana konta, spóźniona odpowiedź, wylogowanie. Gracz: 375/390/430 px, kopiowanie i udostępnianie (podstawione API przeglądarki), obraz QR, wybór gry i wyłączony program. Nie obejmuje natywnego okna udostępniania ani skanowania QR fizycznym telefonem.
- Przeglądarka z włączoną blokadą i funkcjami SQL na lokalnej bazie (podstawione logowanie i pokoje): 3 rozgrywki gościa, limit, wybór 3 gier, gra bez limitu, blokada czwartej, telewizor.
- Prawdziwy Supabase Auth w jednorazowym środowisku CI (`referral-local-stack.yml`): rejestracja z e-mailem, Klucz, odblokowanie, konto Google (bez ekranu Google), Polowanie z RLS, brak dostępu klientów.
- Niesprawdzone: prawdziwy ekran logowania Google, produkcyjna baza pokojów z włączoną blokadą, fizyczny telewizor.

## Zewnętrzne silniki
- Polowanie na Milionera: gry powstają insertem do `public.games` w tej samej centralnej bazie. Gotowy, niewdrożony trigger: `docs/sql/zagraj-referrals-external-gate-review.sql`. Gość ma tam osobny limit 3 gier, liczony po koncie anonimowym. Silnik obsługuje błędy `ZAGRAJ_HOST_*` na gałęzi `zapros-do-gry-komunikaty` (niescalona). Można ją scalić przed triggerem: bez niego niczego nie zmienia.
- Zasięg: cała gra działa w przeglądarce, serwer nie bierze udziału w starcie. Blokady nie da się egzekwować bez przebudowy. Decyzja właściciela: poza programem (`open_slugs = {floor-party}`, ustawia to migracja).

## Harmonogram
Rekomendacja: `pg_cron`, który już działa w centralnej bazie (`docs/sql/zagraj-referrals-schedule-review.sql`). Endpoint `/api/internal/referrals/process` staje się wtedy zapasowy.

## Otwarte problemy
1. Limit gościa jest w cookie: wyczyszczenie danych przeglądarki go zeruje. Limit Polowania liczy się osobno.
2. Jedna osoba z kilkoma różnymi skrzynkami nadal może polecić samą siebie. Usunięte ręcznie konto może wrócić i dać drugą nagrodę.
3. Przekształcenie konta anonimowego w stałe nie jest poleceniem (brak INSERT do `auth.users`).
4. Okres 30 dni wynika tylko z cookie i liczy się od ostatniego dopisanego kodu.
5. Blokada działa dopiero z `supabase/staged-restrict-room-creation-to-server.sql` i trybem `server-only`.
6. Brak cofania nagrody, odznak, XP, rankingu i analityki kliknięć.

## Decyzje właściciela
Otwarte: dokładny dzień startu, okres atrybucji, nagroda dla poleconego, hasło programu.

## Następne zadania
- Czekamy na dzień startu od właściciela. Plan: `docs/release/zapros-do-gry-start.md`.
- Przy backfillu zapisać jedną zatwierdzoną granicę czasu (początek dnia startu w Europe/Warsaw) i jedną listę gier; próba i naliczenie używają tych samych parametrów. Nie zastępować ich `now()`.
- Panel administratora: scenariusze zmiany konta, wylogowania, spóźnionej odpowiedzi i wyłączenia flagi zaliczone w izolowanym Chromium. Właściciel zaliczył wyłącznie statyczny podgląd gracza; pozostaje ręczny test administratora na izolowanym środowisku z odpowiednią sesją przed aktywacją produkcyjną.

## Kolejność aktywacji (po zgodzie)
Zobacz `docs/release/zapros-do-gry-start.md`.

## Wznowienie pracy
Przeczytaj ten plik, sprawdź `git fetch && git log -5 origin/feature/referral-program-v1` i CI. SQL zmieniaj w plikach źródłowych, potem uruchom generator i testy.
