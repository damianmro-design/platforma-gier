# „Zaproś do gry”: lista kontrolna integracji i startu

Stan: 26.12.2026. **Brak zgody na wdrożenie produkcyjne.** Gałąź: `feature/referral-program-v1`. Szczegóły: [HANDOFF](../HANDOFF.md) i [plan startu](release/zapros-do-gry-start.md).

## Zaliczone na środowiskach izolowanych
- [x] Zasady właściciela: 3 rozgrywki gościa, 3 wybrane gry na potwierdzonym koncie, 1 Klucz za skuteczne polecenie lub 100 Żetonów po odblokowaniu dostępnego katalogu; Zasięg poza programem; dotychczasowe konta zachowują dostęp do katalogu z dnia startu.
- [x] Wspólna definicja widocznej gry; SQL zbiorczy zgodny ze źródłami, pominięta stara funkcja atrybucji.
- [x] Uprawnienia `service_role`, rzeczywiste Supabase Auth w izolacji, rejestracja e-mail, atrybucja Google bez prawdziwego ekranu Google, RLS Polowania: [CI](https://github.com/damianmro-design/platforma-gier/actions/runs/51985457558).
- [x] Worker, ponowienia, równoległe rozliczenia i wykorzystanie Klucza, odrzucone aliasy, audyt ręcznego ponowienia, monitoring: [CI](https://github.com/damianmro-design/platforma-gier/actions/runs/51985457584).
- [x] Strony poleceń gracza i administratora na danych syntetycznych, 375/390/430 px, przełączniki, zmiana konta, kopiowanie, podstawione API udostępniania, obraz QR, wybór gry: [CI](https://github.com/damianmro-design/platforma-gier/actions/runs/51986169914).
- [x] Aktualny `main` (fd8d5109) włączony do gałęzi poleceń bez konfliktów, bez zmian na `main`. Testy `npm ci`, `test:beta`, zabezpieczenia kopii, `next build`, test HTTP: [CI](https://github.com/damianmro-design/platforma-gier/actions/runs/51986170108). Nie twierdzimy, że wykonano osobny lint (brak skryptu lint w package.json).

- [x] Fizyczny iPhone: właściciel potwierdził 6/6 testów (kopiowanie, natywne udostępnianie iOS, wyświetlenie QR, 3 gry, 1 Klucz, przeczytanie powiadomienia), statyczny podgląd bez API i bazy. [Commit podglądu](https://github.com/damianmro-design/platforma-gier/commit/dd218681c9dd4a6483b26bd1e75280ab99b6a6d8).

## Do potwierdzenia przed jakąkolwiek aktywacją produkcyjną
- [ ] Właściciel zatwierdza dokładny dzień startu, granicę dostępu historycznego i ostateczne zasady atrybucji; pozostałe decyzje: nagroda dla poleconego i hasło.
- [ ] Właściciel zatwierdza treści regulaminowe/prywatności oraz wersję podglądową.
- [ ] Pozostałe testy: skan QR drugim urządzeniem (wyświetlenie zaliczone), rzeczywisty ekran logowania Google, ręczny panel administratora z izolowaną sesją oraz kafel profilu przy wyłączonej/niedostępnej funkcji.
- [ ] Zgoda na etapowe scalenie aplikacji i Polowania; obie bazy pozostają bez zmian, flagi wyłączone.
- [ ] Zatwierdzona kopia obu baz i sprawdzone odtworzenie w izolacji.
- [ ] Po zatwierdzonej instalacji migracji osobna próba bez nadawania dostępu (legacy dry-run): konkretna data, lista gier, liczba brakujących uprawnień, osobna zgoda na zapis.
- [ ] Próba programu bez blokady przez co najmniej dzień; brak niewyjaśnionych ostrzeżeń i błędów kolejki. 
- [ ] Po osobnej zgodzie: klucz tworzenia pokoi, tryb server-only i etapowe ograniczenie dostępu publicznego. Test wszystkich gier, telewizora, Polowania oraz dołączania i odzyskiwania rozgrywki. Procedura wycofania gotowa i sprawdzona.
- [ ] Ostateczna zgoda właściciela na bramkę dostępu.

## Ryzyka świadomie nieukrywane
Miękki limit gościa (cookie), osobny limit Polowania, wiele niezależnych skrzynek i ponowne utworzenie usuniętego konta, brak pełnej historii usuniętych poleceń. Nie wprowadzamy dodatkowej identyfikacji graczy bez decyzji właściciela. Monitoring jest zbiorczy, a nie automatycznym mechanizmem blokowania ludzi.
