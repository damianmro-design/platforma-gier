export type GamePlaySetup = {
  players: string;
  time: string;
  host: string;
  screen: string;
  phones: string;
  privacy: string;
  control: string;
  steps: string[];
};

export const GAME_PLAY_SETUP: Record<string, GamePlaySetup> = {
  "co-ludzie-powiedza": {
    players: "4–14 graczy",
    time: "20–30 min (Szybki) lub 45–75 min (Wielki wieczór)",
    host: "Do wyboru: bez prowadzącego (grają wszyscy, rundy prowadzi Graś) albo z prowadzącym (+1 osoba, która nie gra)",
    screen: "Bez prowadzącego wystarczą telefony. Z prowadzącym przyda się TV lub laptop z tablicą wyników",
    phones: "Każdy gracz potrzebuje swojego telefonu",
    privacy: "Nie pokazujcie sobie telefonów, gdy odpowiadacie i głosujecie",
    control: "Z prowadzącym etapy uruchamia prowadzący. Bez prowadzącego Graś przechodzi dalej po odsłonięciu wyników",
    steps: [
      "Wybierzcie tryb, paczkę pytań i to, kto prowadzi. Z prowadzącym twórca pokoju nie gra; bez prowadzącego twórca też dołącza jako gracz.",
      "Pozostali dołączają telefonami i oznaczają gotowość.",
      "Podzielcie graczy na 2 drużyny.",
      "W rundach tajnych patrzcie tylko na swój telefon. Resztę gry widać na telefonach albo na wspólnym ekranie.",
    ],
  },
  "pod-przykrywka": {
    players: "6–14 graczy",
    time: "45–75 min",
    host: "Do wyboru: z prowadzącym (+1 osoba, która nie gra i nie wie, kto jest Oszustem) albo bez prowadzącego, gdy misje prowadzi Graś",
    screen: "Bez prowadzącego telewizor niepotrzebny, wszystko widać na telefonach. Z prowadzącym przyda się TV lub laptop",
    phones: "Każdy gracz potrzebuje swojego telefonu",
    privacy: "Nie pokazujcie nikomu swojego telefonu: widać na nim rolę, hasło i głosy",
    control: "Z prowadzącym tempo ustala prowadzący. Bez prowadzącego Graś sam przechodzi do kolejnych faz, a twórca pokoju może przyspieszyć lub dodać czas",
    steps: [
      "Wybierz tryb: „Gra z prowadzącym” albo „Gra bez prowadzącego”.",
      "Z prowadzącym: twórca pokoju prowadzi grę i nie wlicza się do graczy. Bez prowadzącego: twórca pokoju też jest graczem.",
      "Każdy gracz dołącza na własnym telefonie. Po starcie nie pokazujcie ekranów innym.",
      "Gdy gra prosi o dyskusję lub werdykt, odłóżcie telefony i rozmawiajcie przy stole.",
    ],
  },
  "akta-nocy": {
    players: "5–12 graczy",
    time: "75–115 min, zależnie od sprawy",
    host: "W obu sprawach do wyboru: bez prowadzącego (grają wszyscy, a gra sama prowadzi śledztwo) albo z prowadzącym (+1 osoba, która nie gra)",
    screen: "Bez prowadzącego telewizor niepotrzebny. Z prowadzącym przyda się TV lub laptop jako wspólny ekran",
    phones: "Każdy gracz potrzebuje swojego telefonu",
    privacy: "Nie pokazujcie nikomu swojego telefonu: jest na nim Wasza postać i sekret",
    control: "Z prowadzącym tempo ustala prowadzący. Bez prowadzącego: w Apartamencie 214 prowadzi Graś (twórca pokoju może przyspieszyć), w Ostatnim Kursie system po gotowości graczy",
    steps: [
      "Wybierzcie sprawę i tryb: z prowadzącym albo bez prowadzącego.",
      "W trybie z prowadzącym jedna osoba tworzy pokój jako prowadzący, a 5–12 graczy dołącza na własnych telefonach.",
      "Bez prowadzącego twórca pokoju również dołącza jako gracz. Gdy 5–12 graczy kliknie „Gotowy”, gra wystartuje automatycznie.",
      "Swoje akta czytajcie tylko na swoim telefonie. Śledztwo toczy się przy stole, na głos.",
    ],
  },
  "zakrecone-haslo": {
    players: "3–12 graczy",
    time: "20–35 min",
    host: "Nie trzeba. Przy grze na jednym telefonie lub laptopie jedna osoba wpisuje litery i też gra",
    screen: "Przy grze na jednym telefonie albo laptopie potrzebny jest TV lub laptop, na którym wszyscy widzą koło i hasło. Gdy każdy gra na swoim telefonie, hasło i koło widać też na telefonach, więc telewizor się przyda, ale nie jest konieczny",
    phones: "Wystarczy jeden telefon albo sam laptop. Można też grać każdy na swoim telefonie",
    privacy: "Nic nie trzeba ukrywać. Hasło i koło widzą wszyscy",
    control: "Gra prowadzi rundy automatycznie, aktywny gracz steruje ruchem",
    steps: [
      "📱 Jeden telefon: otwórzcie zagraj.fun/tv na telewizorze i zeskanujcie kod QR. Osoba z telefonem wpisuje litery, a reszta mówi je na głos.",
      "💻 Sam laptop: podłączcie laptop do telewizora i kliknijcie „Graj na tym komputerze”. Litery i hasła wpisujecie na laptopie.",
      "👥 Każdy na swoim telefonie: jedna osoba tworzy pokój i też gra, a reszta dołącza kodem. Jeśli macie telewizor, otwórzcie na nim „Ekran główny”. W swojej turze grasz na telefonie.",
    ],
  },
  "tylko-my": {
    players: "Dokładnie 2 graczy",
    time: "20–30 min",
    host: "Nie trzeba",
    screen: "Telewizor niepotrzebny",
    phones: "Wystarczą 2 telefony, po jednym dla każdej osoby",
    privacy: "Nie pokazujcie sobie odpowiedzi, dopóki gra ich nie odkryje",
    control: "Gra przechodzi dalej automatycznie",
    steps: [
      "Osoba 1 tworzy pokój na swoim telefonie.",
      "Osoba 2 dołącza kodem, linkiem lub QR.",
      "Oboje klikacie „Gotowy”, gra rozpocznie się automatycznie.",
      "Odpowiadajcie osobno i nie pokazujcie sobie ekranów przed odkryciem wyniku.",
    ],
  },
  "szyfr": {
    players: "2–6 graczy",
    time: "45–60 min (z treningiem)",
    host: "Nie trzeba",
    screen: "Telewizor niepotrzebny",
    phones: "Każdy gracz potrzebuje swojego telefonu, a każdy widzi na nim inne informacje",
    privacy: "Nie pokazujcie sobie ekranów. Każdy widzi co innego i opowiada o tym na głos",
    control: "Dowolny gracz może zatwierdzić wspólną odpowiedź",
    steps: [
      "Jedna osoba tworzy operację, pozostali dołączają telefonami.",
      "Każdy patrzy tylko na swój ekran, nie pokazujcie telefonów innym.",
      "Możecie swobodnie opisywać i czytać sobie informacje na głos.",
      "Gdy uzgodnicie rozwiązanie, dowolna osoba wysyła odpowiedź całej drużyny.",
    ],
  },
  "va-banque": {
    players: "2–8 graczy",
    time: "30–45 min",
    host: "Nie trzeba, osoba, która tworzy pokój, też gra",
    screen: "Telewizor niepotrzebny",
    phones: "Każdy gracz potrzebuje własnego telefonu",
    privacy: "Nie pokazujcie sobie stawek ani odpowiedzi",
    control: "Twórca pokoju uruchamia start, dalej rundy prowadzi system",
    steps: [
      "Jedna osoba tworzy pokój i również dołącza jako gracz.",
      "Pozostali wpisują kod na swoich telefonach.",
      "Gdy wszyscy są gotowi, twórca pokoju uruchamia grę.",
      "Licytujcie i odpowiadajcie na własnych ekranach, nie pokazujcie prywatnych stawek innym.",
    ],
  },
};

export function getGamePlaySetup(slug: string) {
  return GAME_PLAY_SETUP[slug] ?? null;
}
