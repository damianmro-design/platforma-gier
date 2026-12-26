# zaGRAj Android / Android TV — test 0.1.0

Niezależna aplikacja pilotażowa. Jeden APK, Android 6.0+ (API 23) z aktualnym Android System WebView. Na telefonie otwiera https://zagraj.fun/, a na Android TV / Google TV https://zagraj.fun/tv. Nie zawiera mechaniki gier, tylko wyświetla działającą platformę przez zabezpieczony WebView. Gra wymaga internetu. Wersja TEST otwiera bieżącą produkcyjną witrynę, nie podgląd PWA; nie wdraża żadnych zmian na stronie.

## Pakiet
- ID testowe: `fun.zagraj.app.debug`, wersja `0.1.0-test`, podpis debug generowany na runnerze CI. Nie używać do dystrybucji produkcyjnej ani sklepu. Aktualizacja z innego runnera może wymagać odinstalowania poprzedniej wersji testowej (z utratą lokalnej sesji).
- Ikona z istniejących assetów zaGRAj, baner launchera TV, obsługa klawiszy przez WebView oraz stronę TV, komunikat i ręczne ponowienie połączenia.
- Jedno uprawnienie INTERNET, HTTPS, brak dostępu WebView do plików/content, brak interfejsu JavaScript–Java, brak ignorowania błędów TLS, brak reklam, nowych usług i sekretów. Główna nawigacja wyłącznie na jawnie wymienionych hostach zaGRAj; zewnętrzne linki klikane przez użytkownika otwierają osobną przeglądarkę, jeśli jest dostępna.
- Adresy zewnętrznego OAuth są blokowane z instrukcją. Logowanie Google wymaga osobnego, zweryfikowanego przepływu OAuth/App Links. Logowanie e-mail i hasło nie jest zmieniane, do testu na urządzeniu. Nie potwierdzono sesji, gier, dźwięku, kodów, wydajności i pilotów na urządzeniach.

## Budowanie
JDK 17, Android SDK 35, Gradle 8.11.1 (AGP 8.10.1).
```sh
gradle --no-daemon :app:assembleDebug :app:lintDebug
```
W GitHub Actions workflow `Android and TV test APK` skompiluje i zweryfikuje podpis APK. W artefakcie udostępni APK, sumę SHA-256 i metadane. Retencja 7 dni; bez publikacji w sklepie.

## Testy na fizycznych urządzeniach
1. Pobrać artefakt z Actions, rozpakować, sprawdzić sumę SHA-256. Instalacja wyłącznie własnego testowego APK przez świadomie zatwierdzony instalator lub ADB na urządzeniu testowym.
2. Telefon: uruchomienie z launchera, strona główna, pion/poziom, wstecz, klawiatura, logowanie testowe e-mail/hasło, wylogowanie.
3. TV: ikonka w launcherze, start na /tv, strzałki pilota i OK, wejście do gry, kod pokoju, wstecz, powrót do menu, widoczność na 720p/1080p/4K. Zasięg w WebView, zewnętrzne gry wymagają dostępnej przeglądarki.
4. Odłączenie internetu tylko podczas testu strony głównej, ręczne ponowienie połączenia. Nie wykonywać nieuzgodnionych zapisów na produkcyjnych kontach/pokojach. Nie testować danych prawdziwych użytkowników.
5. Ustalić osobny proces dla iOS / Apple TV, Samsung Tizen i LG webOS. Ten APK nie działa na tych systemach.
