// Graś jako asystent: odpowiada na pytania o zasady i typowe kłopoty.
// To wyszukiwarka gotowych odpowiedzi, a nie sztuczna inteligencja: działa w przeglądarce,
// nic nie kosztuje i nie zmyśla. Zasady bierze z tych samych plików co strony gier.
import { APARTAMENT_214_RULES, OSTATNI_KURS_RULES } from "@/lib/akta-nocy-rules";
import { GAME_PLAY_SETUP, type GamePlaySetup } from "@/lib/game-play-setup";
import { GAME_PAGE_RULES } from "@/lib/zagraj-game-page-rules";
import { DEFAULT_GAME_CARDS } from "@/lib/zagraj-catalog-defaults";

export type GrasLink = { label: string; href: string };
export type GrasReply = {
  text: string;
  steps?: string[];
  links?: GrasLink[];
  /** Podpowiedzi następnych pytań. Kliknięcie wysyła ten tekst do Grasia. */
  chips?: string[];
  mood?: "idle" | "happy" | "sad" | "tense";
  /** Gra, o której teraz rozmawiacie. Dzięki niej działa samo „a ile osób?”. */
  game?: string;
  /** Graś nie zna odpowiedzi: czat pokazuje wtedy kontakt do człowieka. */
  unknown?: boolean;
  /** Graś sam o coś zapytał i czeka na odpowiedź: liczbę osób albo nazwę gry. */
  expects?: "people" | "game";
  /** Pytanie, do którego brakowało nazwy gry. */
  pending?: string;
};

/** `soft`: ogólna odpowiedź ustępuje zasadom gry, np. „ile kosztuje samogłoska”. */
type Qa = { keys: string[]; reply: Omit<GrasReply, "game">; soft?: boolean };

export type GrasGame = {
  slug: string;
  name: string;
  costume: string;
  page: GrasLink;
  minPlayers: number;
  maxPlayers: number;
  aliases: string[];
  setup: GamePlaySetup;
  rules: readonly (readonly [string, string])[];
  win: string;
  extra: Qa[];
};

const steps = (slug: keyof typeof GAME_PAGE_RULES) =>
  GAME_PAGE_RULES[slug].map(([, title, text]) => [title, text] as const);

const card = (slug: string) => DEFAULT_GAME_CARDS.find((item) => item.slug === slug)!;

function platformGame(
  slug: keyof typeof GAME_PAGE_RULES,
  path: string,
  aliases: string[],
  win: string,
  extra: Qa[] = [],
): GrasGame {
  const { title, minPlayers, maxPlayers } = card(slug);
  return {
    slug, name: title, costume: slug, page: { label: `Strona gry ${title}`, href: path },
    minPlayers, maxPlayers, aliases, setup: GAME_PLAY_SETUP[slug], rules: steps(slug), win, extra,
  };
}

export const GRAS_GAMES: GrasGame[] = [
  platformGame("zakrecone-haslo", "/gry/zakrecone-haslo", ["zakrecon hasl", "zakrecon"],
    "Gracie 6 haseł. Wygrywa osoba, która zbierze najwięcej punktów.", [
      { keys: ["pas.", "pasa.", "pole pas."], reply: { text: "PAS na kole oddaje kolejkę następnej osobie. Punktów z rundy nie tracisz." } },
      { keys: ["bankrut"], reply: { text: "BANKRUT zeruje Twoje punkty z tej rundy. Boli, wiem. Dlatego czasem lepiej wcześniej podać hasło.", mood: "sad" } },
      { keys: ["bez telefon", "sam laptop", "komputer", "laptop"], reply: { text: "Da się zagrać na samym laptopie. Na stronie gry wybierz „Graj na tym komputerze”. Litery i hasła wpisujecie wtedy na laptopie.", links: [{ label: "Zakręcone Hasło", href: "/gry/zakrecone-haslo" }] } },
      { keys: ["jeden telefon", "jednym telefon", "nie ma telefon", "nie maja telefon", "babci", "dziadek"], reply: { text: "Wystarczy jeden telefon. Otwórzcie na telewizorze zagraj.fun/tv, zeskanujcie kod QR i wpiszcie imiona. Prowadzący wpisuje litery i też gra, a reszta mówi je na głos." } },
    ]),
  platformGame("co-ludzie-powiedza", "/gry/co-wy-na-to", ["co wy na to", "wy na to", "co ludzie powiedz"],
    "Wygrywa drużyna, która ma więcej punktów na koniec finału. Ostatnie pytanie finału liczy się ×3, a remis uruchamia dogrywkę.", [
      { keys: ["skad odpowiedz", "ankiet", "prawdziw odpowiedz", "kto odpowiadal", "procent"], reply: { text: "Procenty przy odpowiedziach to szacunki zaGRAj, a nie wyniki prawdziwej ankiety. Wyjątkiem są rundy o Waszej ekipie: tam liczą się odpowiedzi osób z pokoju." } },
      { keys: ["paczk", "temat pytan"], reply: { text: "Paczkę pytań wybierasz przy tworzeniu pokoju, razem z trybem i tym, kto prowadzi." } },
    ]),
  platformGame("pod-przykrywka", "/gry/pod-przykrywka", ["pod przykrywk", "przykrywk"],
    "Po 5 misjach głosujecie. Grupa wygrywa, gdy Oszust jest jednoznacznie najczęściej wskazany. Przy remisie albo pomyłce wygrywa Oszust.", [
      { keys: ["jestem oszust", "jak grac oszust", "bycie oszust", "gram oszust"], reply: { text: "Oszust nie zna hasła, widzi tylko kategorię i pytanie. Odpowiadaj tak, żeby pasowało do wielu haseł z tej kategorii, i słuchaj, co mówią inni. Tylko nie za ogólnie, bo to pierwsze, co rzuca się w oczy.", mood: "tense" } },
    ]),
  platformGame("akta-nocy", "/gry/akta-nocy", ["akta nocy", "aktach nocy", "akt nocy", "apartament", "ostatni kurs", "ostatnim kurs", "sledztw"],
    APARTAMENT_214_RULES.win, [
      { keys: ["klama", "sklama", "wolno klam", "zmysla", "wymysla"], reply: { text: "Każdy może przemilczeć swój sekret albo skłamać, żeby go ukryć. Nikt nie wymyśla jednak faktów, których nie ma w jego aktach." } },
      { keys: ["jakie sprawy", "ktora sprawa", "ile spraw", "roznic", "apartament ostatni"], reply: { text: `Są dwie sprawy. ${APARTAMENT_214_RULES.title}: ${APARTAMENT_214_RULES.time}. ${OSTATNI_KURS_RULES.title}: ${OSTATNI_KURS_RULES.time}, dochodzi mapa pociągu i pytanie, jak zniknął pasażer. W obie gra 5–12 osób.` } },
      { keys: ["jestem sprawc", "jestem morderc", "gram sprawc"], reply: { text: "Cicho, bo usłyszą! Sprawca wygrywa, jeśli nie wskaże go więcej niż połowa pozostałych graczy. Trzymaj się swoich akt, chroń sekret i kieruj rozmowę gdzie indziej.", mood: "tense" } },
    ]),
  platformGame("tylko-my", "/gry/tylko-my", ["tylko my"],
    "Nie gracie przeciwko sobie. Zbieracie wspólne punkty za to, jak dobrze się znacie.", [
      { keys: ["trzy osoby", "3 osoby", "wiecej osob", "wiecej niz dwie"], reply: { text: "Tylko My jest dokładnie dla 2 osób. Dla większej ekipy napisz mi, ile Was jest, a coś dobiorę.", chips: ["Jest nas 4", "Jest nas 8"] } },
    ]),
  platformGame("szyfr", "/gry/szyfr", ["szyfr"],
    "Gracie razem, w jednej drużynie. Cel: rozwiązać wszystkie kody, zanim skończy się czas.", [
      { keys: ["podpowiedz", "utkne", "nie umiemy", "zaciel"], reply: { text: "Każdy etap ma 2 podpowiedzi. Jedna kosztuje 30 sekund. Zanim ją weźmiecie, niech każdy przeczyta na głos wszystko, co widzi u siebie. Zwykle brakuje właśnie tego." } },
      { keys: ["zla odpowiedz", "bledna odpowiedz", "blad koszt", "bledn"], reply: { text: "Błędna odpowiedź kosztuje 20 sekund, więc najpierw się dogadajcie, a potem wysyłajcie." } },
      { keys: ["pokaz telefon", "pokaz ekran", "pokazac telefon", "pokazac ekran", "czyta na glos"], reply: { text: "Ekranów nie pokazujecie, ale możecie mówić o wszystkim, co na nich widzicie. Na tym polega cała zabawa." } },
    ]),
  platformGame("va-banque", "/gry/licytacja", ["licytacj", "va banque"],
    "Po pytaniu finałowym wygrywa osoba z największym kapitałem.", [
      { keys: ["tyle samo", "remis", "rowne ofert"], reply: { text: "Przy remisie najwyższych ofert tylko remisujący podbijają albo pasują. Gdy nadal jest remis, gra losuje, kto odpowiada." } },
      { keys: ["pas.", "spas"], reply: { text: "PAS oznacza stawkę 0 pkt. Nic nie ryzykujesz, ale o pytanie walczą inni." } },
      { keys: ["bankrut", "strac wszystk", "zero punkt"], reply: { text: "Przed finałem nie da się spaść poniżej 100 pkt. W finale możesz już postawić wszystko, więc tam się da." } },
    ]),
  {
    slug: "floor-party", name: "Zasięg", costume: "zasieg",
    page: { label: "Otwórz Zasięg", href: "https://zasieg.zagraj.fun" },
    minPlayers: 2, maxPlayers: 20, aliases: ["zasieg", "zasiegu"],
    setup: {
      players: "2–20 graczy", time: "25–60 min, zależnie od liczby osób",
      host: "Można grać z prowadzącym albo bez",
      screen: "Telewizor się przydaje, bo wszyscy widzą mapę. Otwórzcie na nim zagraj.fun/tv i wybierzcie Zasięg",
      phones: "Z telewizorem wystarczy jeden telefon. Steruje grą i jest mikrofonem",
      privacy: "Nie, wszystko dzieje się na głos", control: "Grą steruje jedna osoba",
      steps: [
        "Otwórzcie Zasięg. Na telewizorze wejdźcie na zagraj.fun/tv i zeskanujcie kod QR telefonem.",
        "Wpiszcie imiona wszystkich graczy.",
        "Pozwólcie na mikrofon, bo gra słucha odpowiedzi.",
        "Każdy wybiera kategorię i ruszacie.",
      ],
    },
    rules: [
      ["Wybierz kategorię", "Każdy dostaje pole na mapie i wybiera temat, w którym jest mocny. Będzie go bronić."],
      ["Zaatakuj sąsiada", "Gra losuje, kto zaczyna. Wskaż sąsiednie pole. Pytania będą z kategorii obrońcy."],
      ["Wygraj pojedynek", "Odpowiadacie na głos, na zmianę. Każdy ma 45 sekund. Dobra odpowiedź zatrzymuje Twój zegar i uruchamia zegar rywala."],
      ["Przejmij mapę", "Komu skończy się czas, ten przegrywa i oddaje pola. Wygrywa ostatnia osoba na mapie."],
    ],
    win: "Wygrywa ostatnia osoba na mapie.",
    extra: [
      { keys: ["mikrofon", "nie slysz", "nie rozpozna", "nie lapie"], reply: { text: "Zasięg słucha odpowiedzi przez mikrofon telefonu. Sprawdźcie po kolei:", steps: ["Czy przeglądarka ma zgodę na mikrofon? Jeśli nie, włącz ją w ustawieniach strony i odśwież grę.", "Połóżcie telefon między rywalami i odpowiadajcie głośno.", "Reszta niech nie podpowiada, bo telefon słyszy wszystkich."] } },
      { keys: ["nie znam odpowiedz", "nie wiem odpowiedz", "dalej.", "pomin pytan"], reply: { text: "Powiedz „dalej”. Zobaczycie poprawną odpowiedź, a po 3 sekundach dostaniesz nowe pytanie. Twój czas nadal leci." } },
      { keys: ["pomylk", "zla odpowiedz", "bledna odpowiedz"], reply: { text: "Za pomyłkę tracisz tylko czas. Próbuj dalej, aż trafisz." } },
      { keys: ["po wygran", "seri"], reply: { text: "Po wygranej atakujesz kolejnego sąsiada albo kończysz serię i gra losuje, kto teraz atakuje. Gdy zostały dwie osoby, ruch przechodzi do rywala." } },
    ],
  },
  {
    slug: "polowanie-na-milionera", name: "Polowanie na Milionera", costume: "polowanie-na-milionera",
    page: { label: "Otwórz Polowanie na Milionera", href: "https://polowanienamilionera.pl" },
    minPlayers: 6, maxPlayers: 14, aliases: ["polowan", "milion"],
    setup: {
      players: "6–14 graczy", time: "60–120 min",
      host: "Można grać z prowadzącym albo zostawić prowadzenie wspólnemu ekranowi",
      screen: "Potrzebny wspólny ekran: telewizor albo laptop, który widzą wszyscy",
      phones: "Każdy gracz potrzebuje własnego telefonu",
      privacy: "Tak, rola, zadania i wskazówki są tylko na Twoim telefonie",
      control: "Wspólny ekran mówi, co dzieje się teraz",
      steps: [
        "Otwórzcie polowanienamilionera.pl na wspólnym ekranie i załóżcie grę.",
        "Każdy dołącza kodem na swoim telefonie.",
        "Przed startem odpowiadacie na kilka pytań o sobie, zgodnie z prawdą.",
        "Dalej poprowadzi Was wspólny ekran.",
      ],
    },
    rules: [
      ["Każdy gra dla siebie", "Wygrać może tylko jedna osoba: ta, która skończy grę z milionem w swojej kopercie."],
      ["Ankieta", "Przed startem odpowiadasz na pytania o sobie, zgodnie z prawdą. Z odpowiedzi powstają zadania i wskazówki."],
      ["Tajny Milioner", "Jedna osoba po cichu dostaje milion. Ukrywa to i próbuje przetrwać eliminacje."],
      ["Zadania drużynowe", "W każdej rundzie gracie w drużynach. Zwycięska drużyna decyduje, kto dostanie wskazówkę."],
      ["Eliminacje", "Głosujecie, kto Waszym zdaniem ma milion. Najczęściej wskazana osoba odpada. Jeśli to był Milioner, milion trafia potajemnie do kogoś innego."],
      ["Finał z kopertami", "Zostają trzy osoby. Pamięciówka ustala kolejność ruchów, a wygrywa ten, kto na końcu ma kopertę z milionem."],
    ],
    win: "Wygrywa tylko jedna osoba: ta, która po finale ma kopertę z milionem.",
    extra: [
      { keys: ["wskazowk"], reply: { text: "Wskazówkę widzi tylko jedna wybrana osoba. Może powiedzieć prawdę, zdradzić tylko część, skłamać albo zachować ją dla siebie." } },
      { keys: ["milioner odpad", "odpadnie milioner"], reply: { text: "Gra toczy się dalej. Milion trafia losowo i po cichu do jednego z pozostałych graczy i teraz to on musi go chronić." } },
    ],
  },
];

export function findGrasGame(slug: string | null | undefined) {
  return GRAS_GAMES.find((game) => game.slug === slug) ?? null;
}

const CONTACT: GrasLink = { label: "Kontakt", href: "/contact" };
const PROFILE: GrasLink = { label: "Mój profil", href: "/profil" };

const START_CHIPS = ["Jak dołączyć do gry?", "Pomóż wybrać grę", "Kod nie działa", "Jak grać na telewizorze?"];

export const GRAS_HELLO: GrasReply = {
  text: "Siema, tu Graś! Nie znacie zasad albo coś się zacięło? Pisz, ogarniemy to, zanim wystygnie pizza.",
  chips: START_CHIPS,
  mood: "happy",
};

export function grasHello(slug?: string | null): GrasReply {
  const game = findGrasGame(slug);
  if (!game) return GRAS_HELLO;
  return {
    text: `Tu Graś! Gracie w ${game.name}. Czego nie wiecie?`,
    chips: gameChips(game), mood: "happy", game: game.slug,
  };
}

/** Pytania na profilu Grasia. Każde musi trafiać w gotową odpowiedź (pilnuje tego test). */
export const GRAS_FAQ = [
  "Jak dołączyć do gry?",
  "Kod nie działa",
  "Wyrzuciło mnie z gry",
  "Gra nie chce wystartować",
  "Jak grać na telewizorze?",
  "Czy muszę mieć konto?",
  "Do czego służą żetony?",
  "Czy to kosztuje?",
];

// Klucz to rdzenie słów oddzielone spacją: w pytaniu muszą wystąpić wszystkie.
// Kropka na końcu znaczy „dokładnie to słowo”, np. „tv.”.
const RESET: Qa["reply"] = {
  text: "Zróbmy szybki reset. Punkty nie znikną, bo gra pamięta stan:",
  steps: ["Odśwież stronę.", "Sprawdź internet. Najprościej przełączyć się z Wi-Fi na dane komórkowe albo odwrotnie.", "Otwórz link w Chrome lub Safari, a nie w oknie Messengera czy Instagrama.", "Gra prosi o powrót? Wybierz swoje imię, a osoba, która założyła pokój, Cię wpuści."],
  chips: ["Wyrzuciło mnie z gry", "Chcę napisać do człowieka"], mood: "tense",
};

const GENERAL: Qa[] = [
  { soft: true, keys: ["nie dzial"], reply: RESET },
  {
    keys: ["kod nie dzial", "zly kod", "kod blad", "niepoprawn kod", "nie znalezl pokoj", "nie moge dolacz", "kod wygas", "pokoj wygas", "nie wchodzi kod", "kod nie wchodz"],
    reply: {
      text: "Sprawdźmy ten kod:",
      steps: ["Kod ma 4 albo 6 znaków. Porównaj go z ekranem osoby, która założyła pokój.", "Wpisz go na stronie głównej zagraj.fun, w polu „Masz kod pokoju?”.", "Pokój wygasa po 12 godzinach. Kod z wczoraj już nie zadziała.", "Nadal nic? Poproś o link albo kod QR zamiast kodu."],
      links: [{ label: "Wpisz kod", href: "/#dolacz" }], chips: ["Wyrzuciło mnie z gry"],
    },
  },
  {
    keys: ["jak dolacz", "dolaczyc", "gdzie wpis kod", "mam kod", "wejsc do pokoj", "gdzie kod"],
    reply: {
      text: "Dołączysz w kilka sekund:",
      steps: ["Zeskanuj kod QR, kliknij link od znajomego albo wpisz kod na stronie głównej.", "Podaj imię i wybierz awatar. Konto nie jest potrzebne.", "Kliknij „Jestem gotowy” i czekaj na start."],
      links: [{ label: "Wpisz kod", href: "/#dolacz" }], chips: ["Kod nie działa", "Czy muszę mieć konto?"],
    },
  },
  {
    keys: ["wyrzucil", "rozlaczyl", "wrocic do gry", "powrot do gry", "kod powrot", "zamknal strone", "zamknela strone", "zamknalem", "zamknelam", "wylaczyl sie telefon", "rozladowa", "wypadl z gry", "wypadlem", "wypadlam", "wylogowalo z gry"],
    reply: {
      text: "Spokojnie, Twoja postać i punkty czekają. Wróć tak:",
      steps: ["Wejdź jeszcze raz przez ten sam link albo kod pokoju.", "Wybierz swoje imię z listy i kliknij „Poproś o powrót”.", "Osoba, która założyła pokój, dostanie prośbę i Cię wpuści.", "Masz zapisany kod powrotu? Rozwiń „Mam kod powrotu” i wpisz go, wtedy nikt nie musi Cię wpuszczać."],
      chips: ["Kod nie działa"], mood: "tense",
    },
  },
  {
    keys: ["nie startuje", "nie rusza", "nie chce wystart", "nie moge wystart", "nie mozemy wystart", "nie moge zacz", "nie mozemy zacz", "start nie dzial", "nie zaczyna", "przycisk start", "kto startuje"],
    reply: {
      text: "Zwykle brakuje jednej z tych rzeczy:",
      steps: ["Każdy gracz musi kliknąć „Jestem gotowy”. Licznik gotowych widać w poczekalni.", "Musi być dość osób na tę grę. Pod przyciskiem startu zobaczysz, ile potrzeba.", "W grze Co Wy na to? trzeba jeszcze podzielić graczy na drużyny.", "Wszystko się zgadza? Odśwież stronę u osoby, która założyła pokój."],
      chips: ["Pomóż wybrać grę"],
    },
  },
  {
    keys: ["zalozyc pokoj", "stworzyc pokoj", "utworzyc pokoj", "nowy pokoj", "jak zaczac", "zaprosic do gry", "zapros znajom", "wyslac link"],
    reply: {
      text: "Zakładasz pokój raz, a reszta tylko dołącza:",
      steps: ["Wybierz grę na stronie głównej i utwórz pokój.", "W poczekalni zobaczysz kod, kod QR i link. Wyślij znajomym albo pokaż ekran.", "Gdy wszyscy klikną „Jestem gotowy”, ruszacie."],
      links: [{ label: "Wybierz grę", href: "/#gry" }], chips: ["Pomóż wybrać grę"],
    },
  },
  {
    keys: ["jak grac telewizor", "jak grac tv.", "telewizor", "tv.", "na tv", "duzy ekran", "rzutnik", "ekran glown", "smart tv", "chromecast"],
    reply: {
      text: "Na telewizorze gra się najwygodniej:",
      steps: ["Otwórz w telewizorze przeglądarkę i wejdź na zagraj.fun/tv.", "Wybierz grę.", "Zeskanuj telefonem kod QR z ekranu.", "Telewizor nie ma przeglądarki? Podłącz do niego laptopa kablem HDMI i otwórz tę samą stronę."],
      links: [{ label: "zaGRAj na telewizor", href: "/tv" }], chips: ["Zasady Zakręconego Hasła", "Zasady Zasięgu"],
    },
  },
  {
    keys: ["zaciel", "zawies", "nie laduj", "nie wczyt", "bialy ekran", "czarny ekran", "nic sie nie dzieje", "zaciecie", "stoi w miejscu", "nie odswiez", "nic nie widz", "nic nie widac", "nie widac", "nie pokazuj"],
    reply: RESET,
  },
  {
    keys: ["dzwiek", "nie slychac", "glosnosc", "muzyk", "wycisz gr"],
    reply: {
      text: "Nie słychać? Kliknij cokolwiek na stronie, bo przeglądarki często czekają z dźwiękiem na pierwsze dotknięcie. Potem sprawdź głośność i przełącznik wyciszenia w telefonie. W grach z przyciskiem głośnika zobacz, czy jest włączony.",
    },
  },
  {
    keys: ["musze konto", "potrzebn konto", "bez konta", "bez logowan", "bez rejestrac", "konto konieczn", "jako gosc", "trzeba sie logowac", "po co konto", "musze sie logowac"],
    reply: {
      text: "Do gry w pokoju konto nie jest potrzebne, wystarczy imię. Konto przydaje się, gdy chcesz zbierać poziomy, odznaki i żetony albo pisać ze znajomymi.",
      links: [{ label: "Załóż konto", href: "/rejestracja" }], chips: ["Do czego służą żetony?"],
    },
  },
  {
    keys: ["zapomnial hasl", "nie pamietam hasl", "reset hasl", "zmienic hasl", "zmiana hasl", "odzyskac hasl", "nie moge sie zalog", "nie moge zalog", "logowanie nie dzial", "odzyskac konto"],
    reply: {
      text: "Hasła do konta nie widzę i nie zmienię, na szczęście dla nas obu. Zrób tak:",
      steps: ["Sprawdź, czy e-mail jest wpisany bez literówki.", "Konto założone przez Google? Kliknij „Zaloguj przez Google”.", "Hasło przepadło? Kliknij „Nie pamiętasz hasła?”, a dostaniesz e-mail z linkiem do ustawienia nowego.", "Nie ma wiadomości? Zajrzyj do spamu, a potem napisz do zespołu. Nigdy nie wysyłaj nam hasła."],
      links: [{ label: "Ustaw nowe hasło", href: "/nie-pamietam-hasla" }, { label: "Logowanie", href: "/login" }, CONTACT],
    },
  },
  {
    keys: ["nie przysz mail", "nie dosta mail", "mail nie przychodz", "potwierdz mail", "potwierdzen e-mail", "link aktywac", "aktywowac konto", "nie doszedl mail"],
    reply: {
      text: "Zajrzyj do spamu i zakładki Oferty. Jeśli nic tam nie ma, sprawdź, czy adres był bez literówki, i spróbuj jeszcze raz. Nadal cisza? Napisz do zespołu.",
      links: [CONTACT],
    },
  },
  {
    keys: ["zalozyc konto", "rejestrac", "zarejestrowac", "nowe konto"],
    reply: { text: "Podajesz e-mail i hasło (co najmniej 8 znaków). Możesz też wejść przez Google, wtedy hasła nie potrzebujesz.", links: [{ label: "Załóż konto", href: "/rejestracja" }] },
  },
  {
    keys: ["zmienic nazw", "zmienic nick", "zmiana nick", "zmienic imie", "zmian imien", "zmian nazw", "zmian awatar", "zmienic awatar", "zmienic avatar", "edytowac profil", "opis profil", "ustawic nastroj"],
    reply: { text: "Nazwę, awatar, opis i nastrój zmienisz w Moim profilu. Pamiętaj, żeby na końcu kliknąć „Zapisz profil”.", links: [PROFILE] },
  },
  {
    keys: ["usunac konto", "usun konto", "skasowac konto", "skasuj konto", "usunac dane"],
    reply: { text: "Usunięcie konta załatwia zespół zaGRAj. Napisz z adresu, na który masz konto. Razem z kontem znikają też Twoje rozmowy.", links: [CONTACT], mood: "sad" },
  },
  {
    keys: ["zeton", "monet", "zarobic punkt"],
    reply: {
      text: "Żetony dostajesz za granie z konta i wydajesz w sklepie na okładki profilu i prezenty. Kupić się ich nie da.",
      steps: ["+20 za ukończoną grę i jeszcze +30 za wygraną.", "+50 za nową odznakę.", "+100 za nowy poziom.", "Za gry i wygrane najwyżej 200 dziennie. Naliczają się, gdy otworzysz Mój profil."],
      links: [{ label: "Sklep", href: "/sklep" }, PROFILE],
    },
  },
  {
    keys: ["sklep", "okladk", "prezent"],
    reply: { text: "W sklepie wymieniasz żetony na okładki profilu i prezenty. Prezent wyślesz z profilu gracza, najwyżej 10 dziennie i 3 jednej osobie.", links: [{ label: "Sklep", href: "/sklep" }], chips: ["Do czego służą żetony?"] },
  },
  {
    keys: ["poziom", "xp.", "odznak", "ranking", "awans", "statystyk"],
    reply: { text: "Grając z konta, zbierasz XP, a z nim poziomy od Rozgrzewki do Legendy zaGRAj. Do tego dochodzą odznaki i miejsce w rankingu. Wszystko widać w Moim profilu.", links: [PROFILE, { label: "Ranking", href: "/ranking" }] },
  },
  {
    keys: ["dodac znajom", "dodaj znajom", "zaprosic znajom", "jak znajom", "znalezc gracz", "szukac gracz", "lista znajom"],
    reply: { text: "Otwórz zaGADAj, wpisz co najmniej 3 znaki nazwy gracza i wejdź na jego profil. Tam jest „Dodaj do znajomych”.", links: [{ label: "zaGADAj", href: "/wiadomosci" }] },
  },
  {
    keys: ["nie moge napisac", "kto moze do mnie", "kto moze pisac", "wiadomosc prywat", "ustawienia czat", "zagadaj", "wyslac wiadomosc", "napisac do gracz"],
    reply: { text: "Wiadomości wysyłasz w zaGADAj. Część graczy przyjmuje je tylko od znajomych, więc najpierw wyślij zaproszenie. Kto może pisać do Ciebie, ustawisz pod ikoną ⚙️ nad listą czatów.", links: [{ label: "zaGADAj", href: "/wiadomosci" }] },
  },
  {
    keys: ["zablokow", "zglosic gracz", "zglosic profil", "obraza", "nekan", "wyzywa", "hejt", "groz mi", "przesladuj"],
    reply: {
      text: "Nikt nie ma prawa Cię tu obrażać. Zrób dwie rzeczy:",
      steps: ["W rozmowie kliknij ⋯ i „Zablokuj gracza”. Nie będziecie mogli do siebie pisać.", "Na profilu tej osoby kliknij ⋯ i „Zgłoś profil”. Zgłoszenie obejrzy człowiek z zespołu."],
      links: [CONTACT], mood: "idle",
    },
  },
  {
    soft: true,
    keys: ["koszt", "za darmo", "darmow", "platn", "ile kosztuje", "cena", "zaplacic", "abonament", "bezplatn"],
    reply: { text: "Teraz wszystko jest za darmo: gry, konto i ja. Żetonów też nie da się kupić, dostajesz je za granie.", mood: "happy" },
  },
  {
    keys: ["zainstalowac", "instalowac", "aplikacj", "pobrac", "app store", "google play"],
    reply: { text: "Nic nie instalujesz. Wszystko działa w przeglądarce, na telefonie, laptopie i telewizorze." },
  },
  {
    keys: ["zdalnie", "na odleglosc", "przez internet", "kazdy u siebie", "rozne domy", "rozne miast", "discord", "zoom.", "wideorozmow"],
    reply: { text: "Nasze gry są pomyślane dla ekipy w jednym pokoju, bo dużo dzieje się na głos. Na odległość potrzebujecie do tego rozmowy głosowej albo wideo. Najłatwiej pójdzie w grach, w których każdy ma swój telefon, np. Licytacji, Szyfrze albo Tylko My." , chips: ["Zasady Szyfru", "Zasady Licytacji"] },
  },
  {
    keys: ["jakie gry", "lista gier", "jakie macie", "ile gier", "wszystkie gry"],
    reply: { text: `Mamy ${GRAS_GAMES.length} gier: ${GRAS_GAMES.map((game) => game.name).join(", ")}. Napisz, ile Was jest, a coś dobiorę.`, chips: ["Jest nas 2", "Jest nas 5", "Jest nas 10"], links: [{ label: "Wszystkie gry", href: "/#gry" }] },
  },
  {
    keys: ["prowadzacy.", "kto to prowadzac", "bez prowadzac", "prowadzacego."],
    reply: { text: "Prowadzący steruje grą, ale sam nie gra. W grach Co Wy na to?, Pod Przykrywką i Akta Nocy możecie zagrać bez niego: przy tworzeniu pokoju wybierzcie „Gra bez prowadzącego”. W Zakręconym Haśle, Licytacji, Szyfrze i Tylko My prowadzący nie jest potrzebny.", chips: ["Zasady Co Wy na to?", "Zasady Pod Przykrywką"] },
  },
  {
    keys: ["czlowiek", "napisac do zespol", "kontakt", "obsluga", "administrator", "wlasciciel", "zglosic blad", "zglosic problem", "znalazl blad", "reklamacj", "pomysl na", "wspolprac"],
    reply: {
      text: "Jasne, czasem potrzebny jest człowiek. Napisz do zespołu zaGRAj i podaj nazwę gry, mniej więcej godzinę i kod pokoju. Zrzut ekranu też pomoże. Haseł nie wysyłaj.",
      links: [CONTACT], unknown: true,
    },
  },
  {
    keys: ["kim jestes", "kto ty", "co potrafisz", "w czym pomoz", "co umiesz", "pomoc.", "pomocy.", "pomoz.", "jestes bot", "jestes robot", "sztuczna inteligenc", "jestes ai.", "jestes prawdziw", "chatgpt"],
    reply: { text: "Jestem Graś, automat z anteną. Znam zasady wszystkich gier i typowe kłopoty z pokojem, telewizorem i kontem. Nie jestem człowiekiem i nie zmyślam: jak czegoś nie wiem, mówię wprost.", chips: START_CHIPS, mood: "happy" },
  },
  {
    keys: ["zart.", "zarcik", "dowcip", "rozsmiesz", "kawal."],
    reply: { text: "Dlaczego koło w Zakręconym Haśle nigdy się nie spóźnia? Bo zawsze wyrabia się na zakręcie. Dobra, wracam do zasad.", mood: "happy" },
  },
  { keys: ["dzieki.", "dziekuj", "dzienks", "super.", "juz dziala.", "ekstra.", "swietnie.", "ok.", "okej.", "dobra."], reply: { text: "Od tego jestem! Miłego grania.", mood: "happy" } },
  { keys: ["czesc.", "hej.", "hejka", "siema", "dzien dobry", "witaj", "elo.", "joł.", "halo.", "dobry wieczor"], reply: { ...GRAS_HELLO, text: "Siema! W czym pomóc?" } },
  { keys: ["glupi", "debil", "idiot", "beznadziejn", "do bani"], reply: { text: "Auć, aż mi antena opadła. Napisz jednym zdaniem, co nie działa, a spróbuję jeszcze raz.", chips: START_CHIPS, mood: "sad" } },
  {
    keys: ["co teraz", "co robic", "co mam zrob", "co mamy zrob", "co mam robic", "co mamy robic", "nie wiem co"],
    reply: { text: "W trakcie gry kliknij „?”, czyli CO TERAZ, w prawym dolnym rogu ekranu (w Aktach Nocy jest na górze). Zobaczysz, kto teraz działa, gdzie i co będzie dalej. Ja znam zasady, ale nie podglądam Waszej gry.", chips: ["Jakie są zasady?", "Gra się zacięła"] },
  },
  { keys: ["wylogowac", "wyloguj"], reply: { text: "Wylogujesz się w Moim profilu.", links: [PROFILE] } },
  { keys: ["pa.", "do widzenia", "nara.", "na razie"], reply: { text: "Trzymajcie się i niech wygra najlepszy!", mood: "happy" } },
];

const CRISIS = /samoboj|(chce|chcialb\w*|zamierzam|mysle zeby|planuje) (sie )?(zabic|umrzec|powiesic)|nie chce (mi sie )?(juz )?zyc|odebrac sobie zycie|skrzywdzic siebie|zrobic sobie krzywde|okaleczam|(tne|zabije) sie/;

const CRISIS_REPLY: GrasReply = {
  text: "To brzmi poważnie, więc odkładam żarty. Jestem tylko automatem do gier i nie umiem pomóc tak, jak na to zasługujesz, ale są ludzie, którzy umieją. Porozmawiaj z nimi teraz albo powiedz o tym komuś bliskiemu.",
  steps: ["Bezpośrednie zagrożenie życia: 112.", "Dorośli: 800 70 2222, Centrum Wsparcia, całą dobę.", "Dzieci i młodzież: 116 111, całą dobę."],
  links: [{ label: "Zadzwoń 112", href: "tel:112" }, { label: "Zadzwoń 800 70 2222", href: "tel:800702222" }, { label: "Zadzwoń 116 111", href: "tel:116111" }],
};

export function normalizeQuestion(text: string) {
  return text.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

/** Jedna literówka: zamieniona, zgubiona albo dodana litera. */
function nearly(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const restA = a.slice(i), restB = b.slice(i);
  return restA.slice(1) === restB.slice(1) || restA === restB.slice(1) || restA.slice(1) === restB ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2));
}

function hasStem(words: string[], stem: string) {
  if (stem.endsWith(".")) return words.includes(stem.slice(0, -1));
  return words.some((word) => word.startsWith(stem) ||
    (stem.length >= 6 && word[0] === stem[0] && word.length >= stem.length - 1 && [0, 1].some((extra) => nearly(word.slice(0, stem.length + extra), stem))));
}

function keyScore(words: string[], keys: string[]) {
  let best = 0;
  for (const key of keys) {
    const stems = normalizeKey(key);
    if (stems.every((stem) => hasStem(words, stem))) {
      best = Math.max(best, stems.reduce((sum, stem) => sum + Math.min(stem.length, 7) + 2, 0));
    }
  }
  return best;
}

const normalizeKey = (key: string) => key.toLowerCase().replace(/ł/g, "l").replace(/-/g, " ").split(" ");

function bestQa(words: string[], list: Qa[]) {
  let best: Qa | null = null, score = 0;
  for (const item of list) {
    const value = keyScore(words, item.keys);
    if (value > score) { best = item; score = value; }
  }
  return { best, score };
}

function mentionedGame(words: string[]) {
  let best: GrasGame | null = null, score = 0;
  for (const game of GRAS_GAMES) {
    const value = keyScore(words, game.aliases);
    if (value > score) { best = game; score = value; }
  }
  return best;
}

function gameChips(game: GrasGame) {
  return ["Jakie są zasady?", "Ile osób może grać?", "Czy potrzebny jest telewizor?", "Kto wygrywa?"].concat(game.slug === "akta-nocy" ? ["Czy mogę kłamać?"] : []);
}

function rulesReply(game: GrasGame): GrasReply {
  return {
    text: `${game.name} w skrócie:`,
    steps: game.rules.map(([title, text]) => `${sentence(title)} ${text}`),
    links: [game.page], chips: gameChips(game).slice(1), game: game.slug, mood: "happy",
  };
}

const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

function gameIntents(game: GrasGame): Qa[] {
  const { setup } = game;
  const make = (keys: string[], text: string, more: Partial<GrasReply> = {}): Qa => ({ keys, reply: { text: sentence(text), chips: gameChips(game), ...more } });
  return [
    { keys: ["zasad", "jak grac", "jak sie gra", "jak w to grac", "na czym polega", "o co chodzi", "o co w tym", "instrukcj", "reguly.", "wytlumacz", "nie rozumiem", "co to za gra", "opowiedz", "zdoby punkt", "za co punkt", "punktacj", "liczy punkt"], reply: rulesReply(game) },
    make(["ile osob", "ilu gracz", "ile gracz", "ilu moze", "ilu nas", "liczb osob", "liczb gracz", "minimum", "maksymaln", "we dwoje", "we dwojke", "w dwie osoby"], `${game.name}: ${setup.players}.`),
    make(["ile trwa", "jak dlugo", "ile czasu", "ile minut", "ile to zajm", "czas gry"], `${game.name} trwa ${setup.time}`),
    make(["prowadzac", "kto prowadz", "bez prowadz", "mistrz gry"], `Prowadzący. ${setup.host}`),
    make(["telewizor", "tv.", "ekran", "laptop", "rzutnik", "komputer"], `Ekran. ${setup.screen}`, { chips: ["Jak grać na telewizorze?", ...gameChips(game).slice(0, 2)] }),
    make(["ile telefon", "kazdy telefon", "jeden telefon", "wlasny telefon", "wlasnego telefon", "potrzebn telefon", "potrzebuj telefon", "smartfon"], `Telefony. ${setup.phones}`),
    make(["podgladac", "pokazac ekran", "pokazac telefon", "pokaz telefon", "pokaz ekran", "prywatn", "tajn odpowiedz"], `Czy coś jest prywatne? ${setup.privacy}`),
    make(["jak zaczac", "zaczac gre", "zaczynamy", "przygotowac", "jak uruchomic", "jak odpalic", "czego potrzeb", "co potrzeb"], `Tak zaczniecie grę ${game.name}:`, { steps: setup.steps, links: [game.page] }),
    make(["kto wygr", "jak wygr", "wygryw", "zwyciez", "kiedy koniec", "koniec gry", "cel gry", "jaki cel"], game.win),
  ];
}

const STOP = new Set("ktory ktora ktore kiedy gdzie dlaczego jakie jaki jaka moge mozna trzeba jest beda bedzie tego temu teraz potem przed kazdy kazda gracz gracze gracza graczy grac gramy gracie gra grze gry pytanie pytania runda rundy rundzie telefon tylko wszyscy jedna jeden osoba osoby osob punkt punkty punktow czasu robic robi znaczy dziala oznacza czyli bardzo jeszcze kosztuje koszt".split(" "));

/** Szuka w krokach zasad tego, o czym jest pytanie, np. „ile kosztuje samogłoska”. */
function ruleStep(game: GrasGame, words: string[]) {
  const asked = words.filter((word) => word.length >= 5 && !STOP.has(word)).map((word) => word.slice(0, Math.max(5, word.length - 4)));
  if (!asked.length) return null;
  let best: readonly [string, string] | null = null, score = 0;
  for (const step of game.rules) {
    const title = normalizeQuestion(step[0]).split(" "), body = normalizeQuestion(step[1]).split(" ");
    const value = asked.reduce((sum, stem) => sum + (title.some((w) => w.startsWith(stem)) ? 3 : body.some((w) => w.startsWith(stem)) ? 1 : 0), 0);
    if (value > score) { best = step; score = value; }
  }
  return best;
}

const NUMBER_WORDS: Record<string, number> = { dwoje: 2, dwojke: 2, dwie: 2, dwoch: 2, para: 2, pary: 2, sam: 1, sama: 1, jeden: 1, jedna: 1, dwa: 2, dwojka: 2, trzy: 3, troje: 3, trojka: 3, trojke: 3, cztery: 4, czworo: 4, czworke: 4, czworka: 4, piec: 5, pieciu: 5, piecioro: 5, piatka: 5, szesc: 6, szesciu: 6, szescioro: 6, szostka: 6, siedem: 7, siedmiu: 7, siedmioro: 7, osiem: 8, osmiu: 8, osmioro: 8, dziewiec: 9, dziewiecioro: 9, dziesiec: 10, dziesiecioro: 10, jedenascie: 11, dwanascie: 12, pietnascie: 15, dwadziescia: 20 };

function peopleCount(words: string[]) {
  for (const word of words) {
    const value = /^\d{1,3}$/.test(word) ? Number(word) : NUMBER_WORDS[word];
    if (value) return value;
  }
  return null;
}

// Słowa, które mogą stać obok samej liczby graczy: „7”, „jest nas 7 osób”, „czy możemy grać w 7”.
const PEOPLE_WORDS = new Set("osob osoby osobe osoba os ludzi graczy gracze nas jest jestesmy bedzie okolo moze jakies chyba tak a w i lub albo do dla na czy mozna mozemy da sie grac zagrac gramy to z ze mna plus tylko tu".split(" "));

function onlyPeople(words: string[]) {
  return peopleCount(words) !== null && words.every((word) => PEOPLE_WORDS.has(word) || /^\d{1,3}$/.test(word) || word in NUMBER_WORDS);
}

const PICK_KEYS = ["wybrac gre", "wybor gry", "w co zagrac", "w co grac", "co zagrac", "polec", "jaka gre", "jaka gra", "ktora gre", "ktora gra", "gra dla", "gry dla", "doradz", "nudzi", "nudno", "jest nas", "mamy osob", "nas."];

function pickGame(words: string[]): GrasReply {
  const count = peopleCount(words);
  if (!count) return { text: "Dobiorę coś do ekipy. Ile Was jest?", expects: "people", chips: ["Jest nas 2", "Jest nas 4", "Jest nas 6", "Jest nas 10"], mood: "happy" };
  const fits = GRAS_GAMES.filter((game) => count >= game.minPlayers && count <= game.maxPlayers);
  if (!fits.length) {
    return count < 2
      ? { text: "Sam ze sobą? Wszystkie nasze gry są dla co najmniej 2 osób. Zadzwoń po kogoś, a ja popilnuję miejsca.", mood: "sad" }
      : { text: `Dla ${count} osób nie mam jednej gry. Największa, Zasięg, mieści 20. Podzielcie się na dwie ekipy i zróbcie dwa pokoje.`, links: [{ label: "Wszystkie gry", href: "/#gry" }] };
  }
  return {
    text: `Dla ${count} osób pasują:`,
    steps: fits.map((game) => `${game.name}: ${card(game.slug).description} (${game.setup.time})`),
    chips: fits.slice(0, 4).map((game) => `Zasady: ${game.name}`),
    links: [{ label: "Wszystkie gry", href: "/#gry" }], mood: "happy",
  };
}

const SPOILER = ["kto jest oszust", "kto oszust", "kto jest sprawc", "kto zabil", "kto jest morderc", "kto jest milioner", "kto ma milion", "zdradz rozwiazan", "podaj rozwiazan", "jakie jest haslo", "powiedz haslo", "podaj odpowiedz", "podaj kod"];

/** Odpowiedź Grasia. `current` to gra z ekranu albo ta, o której ostatnio rozmawialiście, `previous` to jego ostatnia wypowiedź. */
export function askGras(question: string, current?: string | null, previous?: GrasReply | null): GrasReply {
  const text = normalizeQuestion(question);
  const words = text.split(" ").filter(Boolean);
  if (CRISIS.test(text)) return CRISIS_REPLY;
  if (!words.length) return GRAS_HELLO;

  const named = mentionedGame(words);
  const game = named ?? findGrasGame(current);

  // Odpowiedzi na pytania, które zadał sam Graś.
  if (previous?.expects === "game" && previous.pending && named && words.length <= 5) return askGras(previous.pending, named.slug);
  const count = peopleCount(words);
  if (count && !named && (onlyPeople(words) || (previous?.expects === "people" && words.length <= 8))) {
    if (game && previous?.expects !== "people" && count >= game.minPlayers && count <= game.maxPlayers) {
      return { text: `Tak, ekipa ${count}-osobowa pasuje. ${sentence(`${game.name}: ${game.setup.players}`)}`, chips: gameChips(game), game: game.slug, mood: "happy" };
    }
    return pickGame(words);
  }
  if (words.length === 1 && ["tak", "nie", "no", "nom", "jasne", "nwm"].includes(words[0])) {
    return { text: "Potrzebuję trochę więcej szczegółów. Wybierz temat albo napisz jednym zdaniem, w czym pomóc.", chips: game ? gameChips(game) : START_CHIPS, game: game?.slug };
  }

  if (keyScore(words, SPOILER)) {
    return { text: "Ha! Wiem, ale nie powiem. Nawet za pizzę. Zasady wytłumaczę, a zagadkę rozwiążcie sami.", mood: "tense", game: game?.slug, chips: game ? gameChips(game) : START_CHIPS };
  }

  const hard = bestQa(words, GENERAL.filter((item) => !item.soft));
  const general = hard.best ? hard : bestQa(words, GENERAL.filter((item) => item.soft));
  const pick = named ? 0 : keyScore(words, PICK_KEYS);
  if (pick && pick >= general.score && (peopleCount(words) || !game || pick > 9)) return pickGame(words);

  if (game) {
    const own = bestQa(words, game.extra);
    const intent = bestQa(words, gameIntents(game));
    const local = own.score >= intent.score ? own : intent;
    // Przy remisie wygrywa odpowiedź o konkretnej grze.
    if (local.best && (local.score >= general.score || general.best?.soft)) return { ...local.best.reply, game: game.slug };
    const step = general.best && !general.best.soft ? null : ruleStep(game, words.filter((word) => !game.aliases.some((alias) => normalizeKey(alias).some((stem) => word.startsWith(stem)))));
    if (step) return { text: `${sentence(step[0])} ${step[1]}`, game: game.slug, chips: gameChips(game) };
    if (general.best) return { ...general.best.reply, game: game.slug };
    if (named) return rulesReply(named);
  }

  if (general.best) return general.best.reply;
  if (keyScore(words, ["zasad", "jak grac", "jak sie gra", "instrukcj", "wytlumacz", "nie rozumiem", "na czym polega", "o co chodzi", "ile osob", "ile trwa", "kto wygr"])) {
    return { text: "O którą grę pytasz?", expects: "game", pending: question, chips: GRAS_GAMES.map((item) => `Zasady: ${item.name}`), mood: "idle" };
  }
  return {
    text: "Tego nie wiem, a zmyślać nie będę. Spróbuj krócej albo innymi słowami. Możesz też wysłać to pytanie do zespołu zaGRAj.",
    chips: game ? gameChips(game) : START_CHIPS, mood: "sad", unknown: true, game: game?.slug,
  };
}
