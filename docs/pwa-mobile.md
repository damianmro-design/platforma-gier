# zaGRAj Mobile — PWA 1.0

## Zakres
- Next.js App Router, manifest, aktualna ikona zaGRAj (192, 512 i maskable), tryb standalone.
- Instalacja z poziomu przeglądarki na stronie /aplikacja, z nieinwazyjnym CTA na stronie głównej. Lokalna rekomendacja urządzenia (iPhone/iPad, Android, komputer, TV) i dostęp do wszystkich instrukcji niezależnie od detekcji. AirPlay dla Apple TV i HDMI jako alternatywa TV. Bez linków do tymczasowych pakietów testowych.
- Tryb TV już istnieje: /tv, /tv/kod i nawigacja pilotem. PWA nie tworzy drugiego systemu TV ani nowych pokoi.
- Bez paid SDK, nowych zależności, migracji Supabase, zmian autoryzacji lub uprawnień.
- Bez pozycji w sklepach, push i offline gameplay. Tryb gry wymaga połączenia.

## Bezpieczeństwo i aktualizacje
Worker nie zapisuje niczego w Cache Storage. Obsługuje wyłącznie nawigację GET do dokładnego adresu / bez query. Normalna odpowiedź jest zwracana bez modyfikacji, a przy braku sieci zwracany jest komunikat 503. Żądania API, logowanie, linki poleceń, pokoje, ekrany gier, skrypty i inne domeny nie są przechwytywane. Brak skipWaiting, clients.claim i automatycznego przeładowania. Rejestracja tylko na / i /aplikacja, nie w TV.
Aplikacja używa bieżącego backendu, lecz iOS może mieć osobną sesję PWA. Gry na zewnętrznych domenach nie należą do zakresu manifestu.

## Testy przed wdrożeniem produkcyjnym
1. Build check CI, testy PWA i nawigacji TV: node --test scripts/tests/pwa-install.test.mjs scripts/tests/tv-navigation.test.mjs. CI weryfikuje także faktyczne odpowiedzi HTTP na lokalnych trasach. Osobny workflow PWA and TV UI E2E uruchamia lokalną aplikację na 127.0.0.1, Chromium i WebKit, szerokości 375/390/430 px, symulowane zdarzenia instalacji i standalone, rzeczywisty worker offline oraz nawigację TV w rozdzielczościach 720p/1080p/4K. Nie wykonuje logowania ani tworzenia pokoju; blokuje żądania przeglądarki do innych domen i metody inne niż GET/HEAD. Screenshoty są artefaktem CI, nie dowodem instalacji na urządzeniu.
2. Na odizolowanym środowisku testowym HTTPS sprawdzić manifest wskazany w HTML (obecnie /manifest.json; 200, application/json lub application/manifest+json), ikony (200, image/png), worker i nagłówki Cache-Control.
3. Android Chrome: otworzyć /, wejść w /aplikacja, zainstalować przez prompt lub menu, uruchomić ikonę, sprawdzić tryb standalone i ponowne otwarcie.
4. iPhone Safari: dodać do ekranu początkowego, sprawdzić ikonę, tryb standalone, logowanie i linki do zewnętrznych gier.
5. Przy testowym koncie: zalogować się i wylogować, sprawdzić profil, dostęp do dostępnych gier, dołączenie kodem, powrót i zaproszenie z QR. Zweryfikować powrót z zewnętrznej domeny.
6. Sprawdzić 375/390/430 px, brak kolizji z nawigacją, starszą przeglądarkę oraz TV /tv i /tv/kod. Android i iOS testować fizycznie przed uznaniem za gotowe.
7. Odłączyć internet na ekranie głównym, zobaczyć komunikat i odzyskać połączenie. Nie symulować offline na produkcyjnych pokojach.
8. Nie publikować w produkcji ani w sklepach bez osobnej zgody. Nie tworzyć Preview wykorzystującego niezabezpieczoną produkcyjną bazę do testów kont i pokojów.

## Kolejne etapy
- Uzupełnić testy rzeczywistych modeli TV i audyt już dostępnych gier na TV. Nawigacja uwzględnia stare nazwy i kody strzałek, omija niewidoczne i zasłonięte elementy oraz nie generuje sztucznego Enter. Testować pilot fizycznie, w tym Wstecz, OK i klawiaturę kodu, na Samsung Tizen, LG webOS, Android/Google TV.
- Dopiero potem rozważyć opakowania Android/Google TV oraz iOS/tvOS; osobno zweryfikować płatności i wymagania sklepów.


## Apple: bezpłatna ścieżka i dystrybucja
- iPhone/iPad: PWA z Safari (Udostępnij → Do ekranu początkowego → otwórz jako aplikację internetową, jeśli opcja jest dostępna). To bezpłatna opcja bez sklepu; weryfikacja fizyczna po odizolowaniu środowiska lub zaakceptowaniu wdrożenia.
- Natywna wersja iOS: Xcode/Personal Team może instalować wersję na własnych urządzeniach, z ograniczeniami i ponownym podpisywaniem co 7 dni; nie jest to publiczna dystrybucja. App Store/TestFlight wymaga członkostwa Apple Developer Program (99 USD rocznie wg Apple, lokalne ceny mogą się różnić). Nie kupować członkostwa bez zgody. Sama nakładka WWW nie gwarantuje akceptacji sklepu (App Review Guidelines 4.2).
- Apple TV: tvOS nie udostępnia publicznego WebView do opakowania witryny. Bezpłatna alternatywa to AirPlay/Klonowanie ekranu z iPhone/iPad, wspólne Wi-Fi i Apple TV lub zgodny odbiornik. Telefon wyświetlający grę nie jest niezależnym kontrolerem. Docelowy klient tvOS wymaga osobnego natywnego interfejsu i audytu API/stanu pokojów, nie używać prywatnych API.
- Źródła: https://support.apple.com/en-gb/guide/iphone/iphea86e5236/27/ios/27 ; https://developer.apple.com/help/account/basics/about-your-developer-account/ ; https://developer.apple.com/get-started/ ; https://developer.apple.com/design/human-interface-guidelines/web-views ; https://support.apple.com/guide/iphone/stream-video-and-audio-from-your-iphone-iphd668e80e6/ios
- Testowe APK Android/Android TV: gałąź feature/android-tv-apk-test, GitHub Actions run 51947328392. LG IPK i Samsung źródła: feature/tizen-webos-test, run 51947958354. Artefakty są tymczasowe, przeznaczone dla testera, nie umieszczać linków na publicznej stronie. Pakiety mają osobne identyfikatory testowe. Publiczna strona pokazuje aktualnie dostępne bezpłatne ścieżki, a linki do sklepów dopiero po zatwierdzonym wydaniu.


## Nawigacja instalowanej PWA (poprawka przed wydaniem)
- W trybie standalone, poza stroną główną, widoczny pasek Wstecz / Strona główna. Zwykła przeglądarka, /tv, /ekran i widok komputera pozostają bez tego paska. Zależne poddomeny mają własną nawigację.
- Powrót odtwarza poprzednią bezpieczną ścieżkę platformy, również po pełnym przekierowaniu; domyślnie wraca na stronę główną. Historia w pamięci/sessionStorage tej karty zawiera wyłącznie dozwolone ścieżki bez query/hash, kodów pokojów i identyfikatorów prywatnych. Nie cofa ruchów, nie zamyka pokoju i nie odtwarza formularzy z niezapisanymi wartościami. Na /pilot, /pokoj i /gra wymaga potwierdzenia. Przy powrocie do poprzedniego widoku omija automatyczne przekierowania pokojów i logowania.
- Weryfikacja fizyczna iPhone przed publikacją: otworzyć grę w odizolowanym środowisku, sprawdzić pasek przed formularzem Kto dziś gra?, anulowanie powrotu bez utraty wpisanych imion, zaakceptowany powrót do opisu gry, ponowny powrót do gier i oddzielny Strona główna. Nie cofać ani zamykać aktywnego pokoju bez świadomego wyboru. Po zmianie head wymagana ponowna akceptacja wydania.
