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
    screen: "Z prowadzącym: zalecany TV lub laptop z tablicą wyników. Bez prowadzącego: wystarczą telefony",
    phones: "Każdy gracz potrzebuje własnego telefonu",
    privacy: "Tak, część odpowiedzi i głosowań jest prywatna",
    control: "Z prowadzącym etapy uruchamia prowadzący. Bez prowadzącego Graś przechodzi dalej po odsłonięciu wyników",
    steps: [
      "Wybierzcie tryb, paczkę pytań i to, kto prowadzi. Z prowadzącym twórca pokoju nie gra; bez prowadzącego twórca też dołącza jako gracz.",
      "Pozostali dołączają telefonami i oznaczają gotowość.",
      "Podzielcie graczy na 2 drużyny.",
      "W rundach prywatnych patrzcie tylko na własne telefony, a w pozostałych momentach śledźcie wspólny ekran.",
    ],
  },
  "pod-przykrywka": {
    players: "6–14 graczy",
    time: "45–75 min",
    host: "Do wyboru: z prowadzącym (+1 osoba, która nie gra i nie wie, kto jest Oszustem) albo bez prowadzącego, gdy misje prowadzi Graś",
    screen: "Z prowadzącym: zalecany TV lub laptop. Bez prowadzącego: niepotrzebny, wszystko widać na telefonach",
    phones: "Każdy gracz potrzebuje własnego telefonu",
    privacy: "Tak, role, hasła i głosy są prywatne",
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
    host: "Obie sprawy: z prowadzącym (+1 osoba, która nie gra) albo bez prowadzącego, gdy grają wszyscy, a śledztwo prowadzi Graś lub system",
    screen: "Z prowadzącym: zalecany wspólny ekran. Bez prowadzącego: niepotrzebny",
    phones: "Każdy gracz potrzebuje własnego telefonu. Prowadzący może użyć laptopa lub TV jako wspólnego ekranu",
    privacy: "Tak. Postać, sekret i swoje odpowiedzi każdy widzi tylko na własnym telefonie",
    control: "Z prowadzącym tempo ustala prowadzący. Bez prowadzącego: w Apartamencie 214 prowadzi Graś (twórca pokoju może przyspieszyć), w Ostatnim Kursie system po gotowości graczy",
    steps: [
      "Wybierzcie sprawę i tryb: z prowadzącym albo bez prowadzącego.",
      "W trybie z prowadzącym jedna osoba tworzy pokój jako prowadzący, a 5–12 graczy dołącza na własnych telefonach.",
      "Bez prowadzącego twórca pokoju również dołącza jako gracz. Gdy 5–12 graczy kliknie „Gotowy”, gra wystartuje automatycznie.",
      "Prywatne akta czytajcie tylko na swoich telefonach. W etapach wspólnych rozmawiajcie przy stole, a wspólny ekran wykorzystujcie tylko w trybie z prowadzącym.",
    ],
  },
  "zakrecone-haslo": {
    players: "3–12 graczy",
    time: "20–35 min",
    host: "Niepotrzebny. W trybie z jednym telefonem prowadzący steruje i też gra",
    screen: "Gdy gracie razem: TV, laptop lub projektor z kołem i hasłem. Na odległość: niepotrzebny, planszę widać na telefonach",
    phones: "Do wyboru: każdy ma własny telefon albo wystarczy jeden telefon prowadzącego",
    privacy: "Nie, kluczowe informacje są wspólne",
    control: "Gra prowadzi rundy automatycznie, aktywny gracz steruje ruchem",
    steps: [
      "Najprościej: otwórzcie na telewizorze zagraj.fun/tv, zeskanujcie QR jednym telefonem i wpiszcie imiona. Prowadzący wpisuje litery, a reszta mówi je na głos.",
      "Wolicie, żeby każdy miał własny telefon? Jedna osoba tworzy pokój i też może grać.",
      "Otwórzcie osobny „Ekran główny” na TV, laptopie lub projektorze.",
      "Każdy gracz dołącza telefonem i klika „Gotowy”.",
      "Podczas rozgrywki patrzcie na ekran główny, a osoba w swojej turze wykonuje akcje na telefonie.",
      "Na odległość: wybierzcie „Gramy na odległość”. Planszę każdy widzi na swoim telefonie.",
    ],
  },
  "tylko-my": {
    players: "Dokładnie 2 graczy",
    time: "20–30 min",
    host: "Niepotrzebny",
    screen: "Niepotrzebny, bez TV i bez wspólnego ekranu",
    phones: "Dokładnie 2 telefony, po 1 dla każdej osoby",
    privacy: "Tak, odpowiedzi pozostają ukryte do wspólnego odkrycia",
    control: "Gra przechodzi dalej automatycznie",
    steps: [
      "Osoba 1 tworzy pokój na swoim telefonie.",
      "Osoba 2 dołącza kodem, linkiem lub QR.",
      "Oboje klikacie „Gotowy”, gra rozpocznie się automatycznie.",
      "Odpowiadajcie osobno i nie pokazujcie sobie ekranów przed odkryciem wyniku.",
      "Na odległość: wyślij link do pokoju, a każde z Was gra na swoim telefonie.",
    ],
  },
  "szyfr": {
    players: "2–6 graczy",
    time: "45–60 min (z treningiem)",
    host: "Niepotrzebny",
    screen: "Niepotrzebny, bez telewizora",
    phones: "Każdy gracz potrzebuje własnego telefonu",
    privacy: "Tak, każdy widzi inne fragmenty informacji",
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
    host: "Niepotrzebny, twórca pokoju również jest graczem",
    screen: "Niepotrzebny, każdy gra na swoim telefonie",
    phones: "Każdy gracz potrzebuje własnego telefonu",
    privacy: "Tak, stawki i część odpowiedzi są prywatne",
    control: "Twórca pokoju uruchamia start, dalej rundy prowadzi system",
    steps: [
      "Jedna osoba tworzy pokój i również dołącza jako gracz.",
      "Pozostali wpisują kod na swoich telefonach.",
      "Gdy wszyscy są gotowi, twórca pokoju uruchamia grę.",
      "Licytujcie i odpowiadajcie na własnych ekranach, nie pokazujcie prywatnych stawek innym.",
      "Na odległość: wyślij link do pokoju, a każdy gra na swoim telefonie.",
    ],
  },
};

export function getGamePlaySetup(slug: string) {
  return GAME_PLAY_SETUP[slug] ?? null;
}
