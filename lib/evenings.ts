import type { CatalogGame } from "@/lib/zagraj-catalog-defaults";

export type EveningMood = "laugh" | "bluff" | "think";
export type EveningStep = { time: string; title?: string; text: string; ideasTitle?: string; ideas?: string[]; game?: string };
export type Evening = {
  slug: string; title: string; lead: string; seoTitle: string; description: string;
  // Liczba wszystkich osób w pokoju. Najmniejszy skład zakłada grę bez prowadzącego, jeśli gra na to pozwala.
  minPeople: number; maxPeople: number; minutes: number; duration: string; mood: EveningMood;
  cover: string; checks: string[]; steps: EveningStep[];
};

const TRUTHS: EveningStep = {
  time: "0:00", title: "Dwie prawdy i kłamstwo",
  text: "Każdy mówi o sobie trzy rzeczy, z których jedna jest zmyślona. Reszta zgaduje która. Kwadrans wystarczy, żeby wszyscy się odezwali.",
  ideasTitle: "Brak pomysłu? Zacznij od tego:",
  ideas: ["najdziwniejsza praca w życiu", "najgorsza potrawa z wakacji", "spotkanie ze znaną osobą", "szkolna wpadka, o której nikt nie wie"],
};

// Gotowe plany wieczoru. Liczbę graczy i czas gier pokazujemy z katalogu,
// a zgodność planów z grami pilnuje scripts/tests/evenings.test.mjs.
export const EVENINGS: Evening[] = [
  {
    slug: "domowka-bez-ciszy-przy-stole", title: "Domówka bez ciszy przy stole", cover: "co-ludzie-powiedza",
    lead: "Dwie godziny dla 4–12 osób. Zaczynacie spokojnie, kończycie głośno. Nic nie trzeba kupować ani instalować.",
    seoTitle: "Domówka: gotowy plan na 2 godziny gier | zaGRAj",
    description: "Gotowy plan domówki dla 4–12 osób: rozgrzewka, dwa teleturnieje na telefony i lista przygotowań. Bez planszówek i instalowania aplikacji.",
    minPeople: 4, maxPeople: 12, minutes: 120, duration: "około 2 godzin", mood: "laugh",
    checks: ["Telewizor lub laptop włączony", "Telefony naładowane", "Przekąski pod ręką", "Zdecydowane, czy drugą grę prowadzi ktoś z Was, czy Graś"],
    steps: [
      TRUTHS,
      { time: "0:15", game: "zakrecone-haslo", text: "Hasła, litery i koło ryzyka. Otwórzcie ekran główny na telewizorze lub laptopie, a każdy dołączy telefonem. Prowadzący nie jest potrzebny." },
      { time: "0:45", title: "Przerwa i podział na drużyny", text: "Dziesięć minut na przekąski. Podzielcie się na dwie drużyny i zdecydujcie, kto poprowadzi następną grę. Jeśli wszyscy chcą grać, wybierzcie tryb bez prowadzącego i zostawcie to Grasiowi." },
      { time: "0:55", game: "co-ludzie-powiedza", text: "Zgadujecie najpopularniejsze odpowiedzi, także te Waszej ekipy. Zarezerwujcie na nią mniej więcej godzinę." },
      { time: "1:55", title: "Rozdanie nagród", text: "Nagrodźcie najlepszą drużynę, najgorszego kłamcę i odpowiedź wieczoru. Przegrani zmywają." },
    ],
  },
  {
    slug: "kto-tu-klamie", title: "Kto tu kłamie?", cover: "pod-przykrywka",
    lead: "Wieczór blefu dla 6–14 osób. Jedna osoba udaje, że wie, o czym mówicie. Znajdźcie ją, zanim będzie za późno.",
    seoTitle: "Wieczór blefu: plan imprezy dla 6–14 osób | zaGRAj",
    description: "Plan wieczoru z grą w blef dla 6–14 osób: rozgrzewka w kłamaniu, Pod Przykrywką i wielkie ujawnienie. Wystarczą telefony i jeden ekran.",
    minPeople: 6, maxPeople: 14, minutes: 120, duration: "około 2 godzin", mood: "bluff",
    checks: ["Telewizor lub laptop włączony", "Każdy gracz ma naładowany telefon", "Zdecydowane, czy misje prowadzi ktoś z Was, czy Graś", "Miejsca tak ustawione, żeby nikt nie zaglądał w cudzy ekran"],
    steps: [
      { ...TRUTHS, text: "Rozgrzewka przed prawdziwym blefem. Każdy mówi o sobie trzy rzeczy, z których jedna jest zmyślona, a reszta zgaduje która. Zapamiętajcie, kto kłamie najlepiej." },
      { time: "0:20", game: "pod-przykrywka", text: "Agenci znają tajne hasło, Oszust zna tylko kategorię. Pięć misji, przesłuchanie i głosowanie na koniec. Jeśli prowadzi ktoś z Was, sam nie gra. W 6 osób wybierzcie grę bez prowadzącego, wtedy grają wszyscy." },
      { time: "1:35", title: "Wielkie ujawnienie", text: "Teraz Oszust może się przyznać, jak kombinował. Porozmawiajcie o tym spokojnie, zanim zaczniecie rewanż.", ideasTitle: "Zapytajcie się nawzajem:", ideas: ["po czym można było poznać Oszusta?", "kto był niewinny, a wyglądał najgorzej?", "która odpowiedź wszystkich zmyliła?"] },
    ],
  },
  {
    slug: "wieczor-tylko-we-dwoje", title: "Wieczór tylko we dwoje", cover: "tylko-my",
    lead: "Godzina dla dwóch osób i dwóch telefonów. Sprawdzicie, jak dobrze się znacie, i dowiecie się czegoś nowego.",
    seoTitle: "Gra dla dwojga: plan wieczoru we dwoje | zaGRAj",
    description: "Pomysł na wieczór we dwoje: gra Tylko My na dwóch telefonach i pytania na dłuższą rozmowę. Bez telewizora i bez przygotowań.",
    minPeople: 2, maxPeople: 2, minutes: 60, duration: "około godziny", mood: "laugh",
    checks: ["Dwa naładowane telefony", "Wyciszone powiadomienia", "Coś dobrego do picia lub jedzenia"],
    steps: [
      { time: "0:00", game: "tylko-my", text: "Odpowiadacie osobno i przewidujecie swoje wybory. Usiądźcie tak, żeby nie widzieć swoich ekranów. Telewizor nie jest potrzebny." },
      { time: "0:30", title: "Pogadajcie o zaskoczeniach", text: "Wybierzcie po jednej odpowiedzi, której się nie spodziewaliście, i dopytajcie, skąd się wzięła.", ideasTitle: "Pytania na resztę wieczoru:", ideas: ["Co chcesz powtórzyć z ostatniego roku?", "Jaki drobiazg zawsze poprawia Ci humor?", "Czego jeszcze razem nie robiliśmy, a powinniśmy?", "Które nasze wspomnienie opowiadasz innym najchętniej?"] },
    ],
  },
  {
    slug: "sylwester-do-samego-odliczania", title: "Sylwester do samego odliczania", cover: "zakrecone-haslo",
    lead: "Plan od 21:00 do północy dla 4–12 osób. Dwa teleturnieje, bingo i chwila na życzenia, a na odliczanie zdążycie na pewno.",
    seoTitle: "Sylwester w domu: plan zabaw do północy | zaGRAj",
    description: "Gotowy plan Sylwestra w domu dla 4–12 osób, od 21:00 do północy: dwa teleturnieje, bingo, przewidywania na nowy rok i czas na odliczanie.",
    minPeople: 4, maxPeople: 12, minutes: 180, duration: "od 21:00 do północy", mood: "laugh",
    checks: ["Telewizor lub laptop włączony", "Telefony naładowane przed 21:00", "Pobrane i wydrukowane plansze bingo", "Kartki i długopisy", "Zdecydowane, czy pierwszą grę prowadzi ktoś z Was, czy Graś"],
    steps: [
      { time: "21:00", game: "co-ludzie-powiedza", text: "Zacznijcie od największej gry, póki wszyscy mają energię. Podzielcie się na dwie drużyny. Prowadzi ktoś z Was, kto sam nie gra, albo Graś, i wtedy grają wszyscy." },
      { time: "22:15", title: "Przerwa i bingo", text: "Czas na jedzenie. Rozdajcie plansze bingo i skreślajcie to, co naprawdę wydarzy się do północy. Wygrywa pierwszy pełny rząd. Plansze pobierzesz na stronie Inspiracje." },
      { time: "22:45", game: "zakrecone-haslo", text: "Krótka gra na wspólnym ekranie, do której łatwo dołączyć po przerwie. Prowadzący nie jest potrzebny, więc grają wszyscy." },
      { time: "23:20", title: "Przewidywania na nowy rok", text: "Każdy zapisuje na kartce jedno życzliwe przewidywanie dla osoby po lewej. Czytacie na głos, a kartki chowacie do następnego Sylwestra.", ideasTitle: "Na początek zdania:", ideas: ["W nowym roku wreszcie…", "Wszyscy zdziwią się, gdy…", "Najlepszą decyzją będzie…"] },
      { time: "23:50", title: "Odliczanie", text: "Kieliszki w dłoń, telefony na bok. Szczęśliwego Nowego Roku!" },
    ],
  },
  {
    slug: "sledztwo-po-kolacji", title: "Śledztwo po kolacji", cover: "akta-nocy",
    lead: "Kryminalny wieczór dla 5–12 osób. Każdy dostaje rolę i sekret, a jedna osoba przy stole zna prawdę o zbrodni.",
    seoTitle: "Wieczór kryminalny w domu: plan śledztwa | zaGRAj",
    description: "Plan wieczoru kryminalnego w domu dla 5–12 osób: role, dowody, przesłuchania i finał z Aktami Nocy. Bez drukowania i kostiumów.",
    minPeople: 5, maxPeople: 12, minutes: 140, duration: "około 2 godzin i 20 minut", mood: "bluff",
    checks: ["Każdy ma naładowany telefon", "Kolacja zjedzona, stół wolny", "Wybrana sprawa: Apartament 214 albo Ostatni Kurs", "Wybrany tryb: bez prowadzącego albo z dodatkową osobą, która prowadzi na wspólnym ekranie"],
    steps: [
      { time: "0:00", title: "Światła w dół, role w dłoń", text: "Wybierzcie sprawę i dołączcie do pokoju. Prywatne akta każdy czyta tylko u siebie. Przygaście światło i puśćcie w tle coś spokojnego." },
      { time: "0:15", game: "akta-nocy", text: "Aplikacja daje fakty, ale śledztwo odbywa się między Wami przy stole. Pytajcie, porównujcie zeznania i pilnujcie własnych sekretów." },
      { time: "2:10", title: "Kto Was przejrzał?", text: "Po rozwiązaniu sprawy nie wstawajcie od razu. To najlepszy moment wieczoru.", ideasTitle: "Pogadajcie o tym:", ideas: ["komu uwierzyliście za szybko?", "który dowód wszyscy przeoczyli?", "czyj sekret był najtrudniejszy do ukrycia?"] },
    ],
  },
  {
    slug: "misja-na-kilka-telefonow", title: "Misja na kilka telefonów", cover: "szyfr",
    lead: "Dla 2–6 osób, które wolą grać razem niż przeciw sobie. Bez telewizora, za to z dużą ilością gadania.",
    seoTitle: "Gra kooperacyjna na telefony: plan misji | zaGRAj",
    description: "Plan na wieczór dla 2–6 osób: kooperacyjna gra Szyfr na telefonach, w której każdy widzi inne informacje. Bez telewizora i prowadzącego.",
    minPeople: 2, maxPeople: 6, minutes: 75, duration: "około 75 minut", mood: "think",
    checks: ["Każdy ma własny telefon", "Kartka i długopis na notatki", "Siedzicie tak, żeby dobrze się słyszeć"],
    steps: [
      { time: "0:00", title: "Zbiórka zespołu", text: "Ustalcie jedną zasadę: nikt nie pokazuje swojego ekranu, ale mówić można o wszystkim, co się na nim widzi. Wybierzcie osobę do notowania." },
      { time: "0:05", game: "szyfr", text: "Każdy widzi inny fragment informacji. Opisujcie dokładnie, słuchajcie uważnie i dopiero potem wysyłajcie wspólną odpowiedź." },
      { time: "1:05", title: "Odprawa po misji", text: "Przyznajcie odznaczenia za zasługi, również te wątpliwe.", ideasTitle: "Do rozdania:", ideas: ["najlepsze ucho zespołu", "najbardziej pewna siebie błędna odpowiedź", "spokój pod presją czasu"] },
    ],
  },
  {
    slug: "quiz-o-wszystko", title: "Quiz o wszystko", cover: "va-banque",
    lead: "Godzina dla 2–8 osób, które lubią mieć rację. Wiedza to połowa sukcesu, druga połowa to odwaga.",
    seoTitle: "Wieczór quizowy w domu: plan na godzinę | zaGRAj",
    description: "Plan wieczoru quizowego dla 2–8 osób: pięć pytań na rozgrzewkę z odpowiedziami i Licytacja, quiz z licytacją na telefonach.",
    minPeople: 2, maxPeople: 8, minutes: 60, duration: "około godziny", mood: "think",
    checks: ["Każdy ma naładowany telefon", "Symboliczna nagroda dla zwycięzcy"],
    steps: [
      { time: "0:00", title: "Pięć pytań na rozgrzewkę", text: "Jedna osoba czyta, reszta odpowiada na głos. Kto pierwszy, ten lepszy.", ideasTitle: "Pytania z odpowiedziami:", ideas: ["Która planeta jest największa w Układzie Słonecznym? Jowisz.", "Ile nóg ma pająk? Osiem.", "Jaka jest stolica Portugalii? Lizbona.", "Kto napisał „Pana Tadeusza”? Adam Mickiewicz.", "Ile pól ma szachownica? 64."] },
      { time: "0:10", game: "va-banque", text: "Najpierw widzicie tylko kategorię i licytujecie, ile jest dla Was warta. Dopiero potem pojawia się pytanie. Telewizor i prowadzący nie są potrzebni." },
      { time: "0:55", title: "Nagroda dla zwycięzcy", text: "Zwycięzca wybiera muzykę do końca wieczoru. Reszta ma prawo do rewanżu." },
    ],
  },
  {
    slug: "duza-ekipa-szybki-start", title: "Duża ekipa, szybki start", cover: "floor-party",
    lead: "Dla 8–20 osób, gdy trzeba szybko porwać cały pokój. Jedna gra, jedna mapa i mnóstwo krótkich pojedynków.",
    seoTitle: "Gra dla dużej grupy: plan dla 8–20 osób | zaGRAj",
    description: "Pomysł na zabawę dla dużej grupy, 8–20 osób: gra Zasięg z pojedynkami w różnych kategoriach. Plan na godzinę i lista przygotowań.",
    minPeople: 8, maxPeople: 20, minutes: 60, duration: "około godziny", mood: "laugh",
    checks: ["Telewizor lub laptop włączony i widoczny dla wszystkich", "Wszyscy w zasięgu głosu", "Zdecydowane, czy gracie z prowadzącym"],
    steps: [
      { time: "0:00", game: "floor-party", text: "Otwórzcie grę na telewizorze lub laptopie, żeby wszyscy widzieli mapę. Dwie osoby stają do pojedynku w wybranej kategorii, a zwycięzca przejmuje terytorium na mapie. Reszta kibicuje i czeka na swoją kolej. Zasady znajdziesz na stronie gry." },
      { time: "0:55", title: "Rewanż albo parkiet", text: "Głosujecie przez podniesienie ręki. Jeśli wygra parkiet, zwycięzca wybiera pierwszą piosenkę." },
    ],
  },
];

const byGame = (catalog: CatalogGame[]) => new Map(catalog.map((game) => [game.slug, game]));

// Plan znika, gdy któraś z jego gier jest ukryta lub jeszcze niedostępna.
export function availableEvenings(catalog: CatalogGame[]): Evening[] {
  const games = byGame(catalog);
  return EVENINGS.filter((evening) => evening.steps.every((step) => {
    if (!step.game) return true;
    const card = games.get(step.game);
    return Boolean(card && card.isVisible && card.status !== "soon");
  }));
}

export function gameHref(game: CatalogGame): string {
  return game.external && game.href ? game.href : (({ "va-banque": "/gry/licytacja", "co-ludzie-powiedza": "/gry/co-wy-na-to" } as Record<string, string>)[game.slug] ?? `/gry/${game.slug}`);
}

export function matchEvenings<T extends Pick<Evening, "minPeople" | "maxPeople" | "minutes" | "mood">>(evenings: T[], people: number, minutes: number, mood: EveningMood): T[] {
  return evenings
    .filter((item) => people >= item.minPeople && people <= item.maxPeople && item.minutes <= minutes)
    .sort((a, b) => Number(b.mood === mood) - Number(a.mood === mood) || b.minutes - a.minutes);
}

export function peopleLabel(evening: Pick<Evening, "minPeople" | "maxPeople">): string {
  return evening.minPeople === evening.maxPeople ? `${evening.minPeople} osoby` : `${evening.minPeople}–${evening.maxPeople} osób`;
}
