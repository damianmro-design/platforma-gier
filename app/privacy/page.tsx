import { LEGAL_CONFIG } from "@/lib/legal-config";
import LegalPageShell, { LegalSection } from "../legal-page-shell";

export const metadata = {
  title: "Polityka prywatności | zaGRAj",
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      eyebrow="Prywatność i dane"
      title="Polityka prywatności"
      intro="Poniżej wyjaśniamy, jakie dane są przetwarzane w zaGRAj, jak wspólne konto łączy różne gry oraz jakie prawa przysługują użytkownikom."
    >
      <LegalSection title="1. Administrator danych">
        <p>
          Administratorem danych osobowych jest{" "}
          <strong className="text-zinc-200">{LEGAL_CONFIG.operatorName}</strong>,
          prowadzący platformę „{LEGAL_CONFIG.serviceName}”. Kontakt w sprawach
          prywatności:{" "}
          <strong className="text-zinc-200">{LEGAL_CONFIG.contactEmail}</strong>.
          Adres administratora: <strong className="text-zinc-200">{LEGAL_CONFIG.operatorAddress}</strong>,{" "}
          {LEGAL_CONFIG.country}.
        </p>
        <p>
          Adres platformy: {LEGAL_CONFIG.serviceUrl}. Data obowiązywania:{" "}
          {LEGAL_CONFIG.privacyEffectiveDate}.
        </p>
      </LegalSection>

      <LegalSection title="2. Wspólne konto zaGRAj">
        <p>
          Konto zaGRAj może być używane w wielu grach dostępnych na platformie,
          w tym w „Polowaniu na Milionera”, „Co Wy na to?”, „Zakręconym Haśle”
          oraz kolejnych grach dodawanych do zaGRAj.
        </p>
        <p>
          Użytkownik loguje się jednym kontem, ale poszczególne gry mogą zachowywać
          własne rankingi, osiągnięcia, statystyki i funkcje specyficzne dla danej gry.
          Przykładowo ranking i odznaki „Polowania na Milionera” pozostają częścią tej gry,
          a zaGRAj może równolegle pokazywać ogólne podsumowanie konta.
        </p>
      </LegalSection>

      <LegalSection title="3. Jakie dane przetwarzamy">
        <p>W zależności od sposobu korzystania z platformy mogą być przetwarzane w szczególności:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>adres e-mail oraz dane techniczne konta i logowania;</li>
          <li>nazwa wyświetlana, awatar i identyfikatory techniczne konta oraz gracza;</li>
          <li>dane o dołączeniu do pokoju, gotowości, drużynie i przebiegu rozgrywki;</li>
          <li>wyniki, miejsca, zwycięstwa, historia gier, XP, poziom i odznaki zaGRAj;</li>
          <li>statystyki i osiągnięcia właściwe dla konkretnej gry;</li>
          <li>
            w grach, które tego wymagają, odpowiedzi ankietowe, głosy, wskazówki,
            role, eliminacje, sekrety lub inne dane wykorzystywane przez mechanikę gry;
          </li>
          <li>dane techniczne o sesji, przeglądarce, błędach i bezpieczeństwie połączenia.</li>
        </ul>
        <p>
          Nie należy wpisywać do formularzy danych szczególnych kategorii ani danych
          osób trzecich, jeżeli nie są potrzebne do korzystania z danej funkcji.
        </p>
      </LegalSection>

      <LegalSection title="4. Cele i podstawy przetwarzania">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-zinc-200">prowadzenie konta i rozgrywek</strong>,
            w tym logowanie, personalizacja profilu, pokoje, przebieg gry i wyniki;
          </li>
          <li>
            <strong className="text-zinc-200">historia, statystyki, XP, poziomy, rankingi i odznaki</strong>,
            jako funkcje konta i poszczególnych gier;
          </li>
          <li>
            <strong className="text-zinc-200">bezpieczeństwo i zapobieganie nadużyciom</strong>,
            w tym weryfikacja sesji i ochrona przed podszywaniem się pod innych graczy;
          </li>
          <li>
            <strong className="text-zinc-200">obsługa kontaktu i reklamacji</strong>;
          </li>
          <li>
            <strong className="text-zinc-200">wiadomości transakcyjne</strong>,
            takie jak potwierdzenie konta, reset hasła i komunikaty bezpieczeństwa.
          </li>
        </ul>
        <p>
          Dane są przetwarzane odpowiednio w celu wykonania usługi, o którą prosi
          użytkownik, oraz w prawnie uzasadnionym interesie administratora związanym
          z bezpieczeństwem, utrzymaniem platformy i obsługą użytkowników.
        </p>
      </LegalSection>

      <LegalSection title="5. Goście i zalogowani użytkownicy">
        <p>
          Do części rozgrywek można dołączyć jako gość bez zakładania konta.
          W takim przypadku platforma nadal może przetwarzać dane niezbędne do
          konkretnej sesji gry, np. nazwę wyświetlaną, awatar, drużynę, odpowiedzi
          i identyfikatory sesji.
        </p>
        <p>
          Długoterminowa historia, XP, poziomy, wspólne odznaki i statystyki między
          grami są przypisywane wyłącznie do stałego, zalogowanego konta zaGRAj.
        </p>
      </LegalSection>

      <LegalSection title="6. Widoczność dla innych graczy">
        <p>
          W zależności od funkcji gry inni uczestnicy mogą widzieć nazwę wyświetlaną,
          awatar, drużynę, wynik, miejsce, wybrane osiągnięcia i inne dane potrzebne
          do prowadzenia rozgrywki.
        </p>
        <p>
          Adres e-mail, hasło i tokeny sesji nie są publikowane innym graczom.
          Szczegółowy zakres widocznych danych może różnić się między grami.
        </p>
      </LegalSection>

      <LegalSection title="6a. Wiadomości, znajomi i powiadomienia (zaGADAj)">
        <p>
          Zalogowani użytkownicy mogą wysyłać sobie prywatne wiadomości tekstowe,
          dodawać znajomych, reagować na wiadomości, blokować i wyciszać inne osoby
          oraz otrzymywać powiadomienia. W tym celu przetwarzamy treść wiadomości,
          informacje o nadawcy i odbiorcy, czas wysłania, stan przeczytania, reakcje,
          listę znajomych, blokad i wyciszeń, ustawienia prywatności oraz krótkotrwałe
          informacje techniczne, np. że ktoś właśnie pisze albo był niedawno aktywny.
        </p>
        <p>
          Domyślnie nikt nie może napisać do użytkownika, dopóki ten sam nie włączy
          odbierania wiadomości. Wiadomości widzą wyłącznie uczestnicy rozmowy.
          Administrator nie czyta prywatnych rozmów, z wyjątkiem treści, które
          użytkownik sam zgłosi jako naruszenie. Wiadomości nie są szyfrowane
          end-to-end.
        </p>
        <p>
          Zgłoszenie wiadomości zapisuje kopię zgłoszonej treści, powód zgłoszenia oraz
          identyfikatory osoby zgłaszającej i nadawcy, aby administrator mógł je
          rozpatrzyć. Podstawą przetwarzania jest wykonanie usługi, o którą prosi
          użytkownik, oraz prawnie uzasadniony interes administratora polegający na
          zapewnieniu bezpieczeństwa i przeciwdziałaniu nadużyciom.
        </p>
      </LegalSection>

      <LegalSection title="7. Polowanie na Milionera i dane specyficzne dla gry">
        <p>
          „Polowanie na Milionera” może przechowywać dodatkowe dane potrzebne do
          własnej mechaniki, m.in. ankietę gracza, Punkty Łowcy, głosy, finały,
          rankingi i odznaki tej gry.
        </p>
        <p>
          Połączenie konta z zaGRAj nie usuwa ani nie zastępuje tych funkcji.
          zaGRAj może odczytywać wybrane podsumowania, aby pokazać łączną historię
          użytkownika, natomiast szczegółowe dane gry pozostają obsługiwane przez
          system „Polowania na Milionera”.
        </p>
      </LegalSection>

      <LegalSection title="7a. Program „Zaproś do gry”">
        <p>
          Gdy program jest włączony, a nowe konto powstaje z linku polecającego,
          zapisujemy, które konto zaprosiło nowego gracza, datę i stan polecenia
          oraz przyznane nagrody i odblokowane gry. Aby nie nagradzać ponownej
          rejestracji tej samej osoby, porównujemy adres e-mail nowego konta
          z adresami istniejących kont.
        </p>
        <p>
          Osoba zapraszająca widzi tylko liczbę, daty i stan swoich poleceń, bez
          nazwy i adresu e-mail zaproszonego gracza. Zapis polecenia znika po
          usunięciu jednego z tych kont. Podstawą jest wykonanie umowy o korzystanie
          z platformy oraz prawnie uzasadniony interes polegający na zapobieganiu
          nadużyciom.
        </p>
      </LegalSection>

      <LegalSection title="8. Odbiorcy i dostawcy infrastruktury">
        <p>
          Dane mogą być przetwarzane przez dostawców niezbędnych do działania
          platformy, w szczególności dostawcę bazy danych i uwierzytelniania
          (Supabase), dostawcę hostingu aplikacji (Vercel), dostawcę poczty
          transakcyjnej skonfigurowanego dla systemu logowania oraz, jeśli użytkownik
          wybierze tę metodę, Google w zakresie logowania OAuth.
        </p>
        <p>
          Jeżeli korzystanie z tych usług wiąże się z transferem danych poza
          Europejski Obszar Gospodarczy, stosowane są mechanizmy przewidziane przez
          obowiązujące przepisy oraz konfigurację danego dostawcy.
        </p>
      </LegalSection>

      <LegalSection title="9. Jak długo przechowujemy dane">
        <p>
          Dane stałego konta i profilu są przechowywane co do zasady do czasu
          usunięcia konta albo skutecznego żądania usunięcia, z zastrzeżeniem danych,
          które muszą być zachowane dłużej ze względu na bezpieczeństwo, rozliczalność
          lub dochodzenie i obronę roszczeń.
        </p>
        <p>
          Dane rozgrywek mogą być przechowywane tak długo, jak są potrzebne do
          historii, statystyk, rankingów, XP, poziomów, odznak i prawidłowego działania
          platformy oraz poszczególnych gier.
        </p>
      </LegalSection>

      <LegalSection title="9a. Przechowywanie wiadomości">
        <p>
          Rozmowy i wiadomości przechowujemy, dopóki istnieją konta ich uczestników.
          Usunięcie konta usuwa również jego rozmowy wraz z wiadomościami. Krótkotrwałe
          dane techniczne (np. informacja „pisze…”, ostatnia aktywność i liczniki
          limitów) są automatycznie usuwane, zwykle w ciągu doby. Kopie zgłoszonych
          treści przechowujemy przez czas potrzebny do rozpatrzenia zgłoszenia oraz,
          w razie potrzeby, do ustalenia, dochodzenia lub obrony roszczeń.
        </p>
      </LegalSection>

      <LegalSection title="10. Cookies i pamięć przeglądarki">
        <p>
          zaGRAj korzysta z mechanizmów technicznych potrzebnych do logowania,
          utrzymania sesji, odzyskania gracza, bezpieczeństwa i działania rozgrywki.
          Obecna wersja nie wykorzystuje cookies reklamowych ani marketingowych.
          Rozmowa z automatycznym asystentem Grasiem jest zapisywana wyłącznie
          w pamięci Twojej przeglądarki i w każdej chwili możesz ją wyczyścić.
        </p>
        <p>
          Gdy program „Zaproś do gry” jest włączony, używamy dwóch własnych cookies:
          zagraj_ref przez 30 dni pamięta kod z linku polecającego, a
          zagraj_guest_rooms przez rok pamięta kody rozgrywek utworzonych bez konta,
          aby stosować ich limit. Nie służą do reklam ani śledzenia na innych stronach.
        </p>
        <p>
          Do mierzenia ruchu korzystamy z Vercel Web Analytics. To statystyki
          zbiorcze (np. liczba odsłon, odwiedzane podstrony, kraj, typ urządzenia
          i przeglądarki, źródło wejścia), zbierane bez cookies i bez tworzenia
          profilu konkretnej osoby. Podstawą jest prawnie uzasadniony interes
          administratora polegający na utrzymaniu i rozwoju platformy.
        </p>
      </LegalSection>

      <LegalSection title="11. Prawa użytkownika">
        <p>
          Na zasadach przewidzianych w RODO użytkownik może żądać dostępu do danych,
          ich sprostowania, usunięcia, ograniczenia przetwarzania, przeniesienia danych
          oraz wnieść sprzeciw wobec przetwarzania opartego na prawnie uzasadnionym
          interesie. W sprawach dotyczących danych należy pisać na:{" "}
          {LEGAL_CONFIG.contactEmail}.
        </p>
        <p>
          Użytkownik ma również prawo złożyć skargę do Prezesa Urzędu Ochrony Danych
          Osobowych, jeżeli uważa, że przetwarzanie narusza przepisy o ochronie danych.
        </p>
      </LegalSection>

      <LegalSection title="12. Automatyczne obliczenia w grach">
        <p>
          zaGRAj i poszczególne gry automatycznie obliczają wyniki, miejsca,
          postęp, XP, poziomy, rankingi i osiągnięcia zgodnie z mechaniką gry.
          Są to funkcje rozrywkowe i nie mają wywoływać skutków prawnych ani
          porównywalnie istotnych skutków dla użytkownika.
        </p>
      </LegalSection>

      <LegalSection title="13. Zmiany polityki">
        <p>
          Polityka może być aktualizowana wraz z rozwojem zaGRAj, np. po dodaniu
          nowych gier, płatności, analityki lub dostawców. Aktualna wersja będzie
          dostępna pod adresem /privacy wraz z datą obowiązywania.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
