# zaGRAj — program poleceń v1

Status: projekt techniczny, bez aktywacji produkcyjnej.

## Audyt 2026-12-25
Centralny projekt auth i ekonomii: polowanie-na-milionera. Potwierdzone tabele: player_profiles, zagraj_token_ledger, zagraj_token_progress, zagraj_reward_levels, zagraj_reward_unlock_events, zagraj_catalog_games, badge_catalog. Projekt platforma-gier zawiera app_private.partyplay_game_results. Nie znaleziono tabel o nazwach referral/invite/entitlement w sprawdzonych schematach. Nie wyklucza to mechanizmów o innych nazwach.

## Katalog z bazy
akta-nocy, co-ludzie-powiedza (Co Wy na to?), floor-party (Zasięg), pod-przykrywka, polowanie-na-milionera, szyfr, tylko-my, va-banque (Licytacja), zakrecone-haslo. Nie potwierdzono jeszcze publicznej dostępności wszystkich pozycji.

## Projekt
- 3 dowolne gry wybiera sam gracz po założeniu konta; gość ma 3 rozgrywki bez konta (zatwierdzone 26.12.2026).
- Goście mogą dołączać do gier bez odblokowania. Uprawnienie dotyczy organizowania.
- Jedno kwalifikowane polecenie daje jeden klucz do samodzielnego odblokowania gry; po pełnym katalogu bonus w istniejącym portfelu. Wartości bonusów do zatwierdzenia.
- Przypisanie tylko nowego konta, jeden polecający, bez samopoleceń. Proponowane okno 30 dni. Potwierdzony e-mail, bez wymogu rozegrania gry (rejestracja jest podstawą nagrody).
- Proponowane encje: referral_codes, referrals, referral_key_ledger, game_entitlements, game_access_policy. Nazwy robocze. RLS, brak bezpośredniego zapisu przez klienta; operacje serwerowe, unikalne klucze źródłowe, transakcje i blokady współbieżności.
- Istniejące saldo Żetonów pozostaje źródłem prawdy. Bonus przez istniejący ledger, bez drugiego portfela.
- Ochrona dostępu istniejących użytkowników: snapshot uprawnień przed aktywacją, zasady do zatwierdzenia.
- Domyślnie wszystkie nowe przełączniki wyłączone. Brak zmian produkcyjnych bez osobnej zgody.

## Bramki wdrożenia
1. Zweryfikować funkcje, ograniczenia i polityki istniejących tabel oraz wszystkie ścieżki tworzenia pokoi, w tym zewnętrzne gry.
2. Projekt schematu i testy na izolowanej bazie; bez migracji produkcyjnej.
3. Implementacja przypisania i aktywacji; testy powtórzeń, współbieżności, samopoleceń, kont anonimowych.
4. Panel gracza i administratora; integracja katalogu i portfela.
5. Testy integracyjne, build, preview i akceptacja właściciela przed publikacją.
