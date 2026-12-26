# zaGRAj Smart TV — LG webOS / Samsung Tizen, test 0.1.0

Dwa niezależne projekty hosted web. Otwierają istniejący publiczny adres https://zagraj.fun/tv w głównym oknie, bez iframe, bez modyfikacji platformy, bez kluczy API lub danych kont i bez dostępu do plików/urządzeń. Lokalny ekran startowy ma duży przycisk OK, komunikat braku połączenia i ręczne ponowienie. Sam test `navigator.onLine` nie gwarantuje dostępności serwera; po przekierowaniu nie kontrolujemy błędów sieciowych ani historii zdalnej strony.

Gra wymaga internetu. Wersje testowe nie zawierają gier offline, nie zmieniają bazy i nie wdrażają PWA PR #184. Zdalna strona działa na produkcji: nie testować kont i pokoi bez osobnej zgody na zapisy testowe. Kompatybilność właściwych gier, starszego silnika JS, pilota, klawiatury, sesji, dźwięku, trybu pełnoekranowego i logowania (zwłaszcza Google) wymaga fizycznego telewizora. Nie obiecujemy obsługi wszystkich roczników.

## LG webOS
- ID testowe: `fun.zagraj.tv.test`, wersja `0.1.0`.
- Oficjalny pakiet `.ipk` jest generowany przez webOS CLI (nie przez ręczne pakowanie). Ikony 80×80 i 130×130 z istniejącego logo. Nie ma usług Luna ani dodatkowych uprawnień.
- Z GitHub Actions pobierz artefakt `zaGRAj-LG-webOS-test` (7 dni retencji), rozpakuj i zweryfikuj SHA256SUMS.txt.
- Na komputerze z Node 20+ zainstaluj oficjalne webOS CLI: `npm install -g @webos-tools/cli@3.2.6`.
- Na własnym zgodnym LG TV zainstaluj oficjalną aplikację Developer Mode, zaloguj się na konto deweloperskie LG, włącz Dev Mode i połącz komputer oraz TV w zaufanej sieci lokalnej. Skonfiguruj urządzenie `ares-setup-device` i klucz przez instrukcję producenta. Nie udostępniaj danych logowania ani klucza.
- `ares-install --device myTV fun.zagraj.tv.test_0.1.0_all.ipk`
- `ares-launch --device myTV fun.zagraj.tv.test`
- Testy w Developer Mode nie są stałą dystrybucją sklepową; pilnuj ważności sesji deweloperskiej.
- Dokumentacja: https://webostv.developer.lge.com/develop/getting-started/developer-mode-app
- Typ aplikacji: https://webostv.developer.lge.com/develop/getting-started/web-app-types

## Samsung Tizen
- Prototyp dla Tizen 5.0+ (robocze minimum, nie deklaracja kompatybilności).
- Pakiet testowy `ZgRjTvTest.ZagrajTV` w config.xml. Tylko uprawnienie internetowe i konkretne hosty zaGRAj, brak wildcard, brak operacji na Tizen API. Zewnętrzne gry/standardy logowania mogą być ograniczone przez politykę nawigacji. Zdalna witryna nie otrzymuje lokalnych przywilejów.
- Artefakt `zaGRAj-Samsung-Tizen-source` to wyłącznie pliki źródłowe, NIE instalowalny certyfikowany WGT. Nie zmieniaj rozszerzenia ZIP na WGT.
- Zainstaluj Tizen Studio, Samsung TV Extensions i Samsung Certificate Extension; utwórz własny profil certyfikatu dla konkretnego TV. Certyfikat i identyfikator urządzenia są obsługiwane wyłącznie lokalnie.
- W Tizen Studio utwórz projekt Web dla Samsung TV, skopiuj pliki katalogu tizen do niego, a jeśli SDK wymaga własnego ID, zachowaj wygenerowany identyfikator. Waliduj config.xml w Studio i zbuduj podpisany pakiet WGT. CLI: `tizen build-web -- <katalog-projektu>` i `tizen package -t wgt -s <profil-certyfikatu> -- <katalog-projektu>/.buildResult`.
- Połącz własny TV przez Developer Mode i przetestuj aplikację. Nie publikuj bez weryfikacji.
- UWAGA: Samsung zwykle blokuje hosted applications w Seller Office, wyjątki wymagają kontaktu z Content Managerem/partnerstwa. Ten projekt nie jest gotowy do sklepu. Wersja sklepowa może wymagać lokalnego pakietu interfejsu i zasobów, osobnych integracji backendu oraz akceptacji Samsung.
- Certyfikaty: https://developer.samsung.com/smarttv/develop/tools/additional-tools/vscode/creating-certificates.html
- Instalacja TV: https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html
- Ograniczenia hosted: https://developer.samsung.com/smarttv/develop/faq/hosted-applications.html

## Testy akceptacyjne na TV
1. Ikona launchera, start do /tv, widoczny fokus, pilot (strzałki, OK i wstecz), 720p/1080p/4K.
2. Przejście do ekranu kodu, wprowadzenie kodu testowego, powrót, brak rozjeżdżania layoutu.
3. Połączenie z internetem i odłączenie podczas startu; ręczne ponowienie. W przypadku awarii po przekierowaniu restart launchera.
4. Sprawdzić dźwięk, aktualność danych i wszystkie gry w kontrolowanym środowisku testowym; nie tworzyć rzeczywistych pokojów/nie logować się jako inni użytkownicy.
5. Odrębnie weryfikować politykę sklepów i zgody producenta. Żadnego automatycznego publikowania.
