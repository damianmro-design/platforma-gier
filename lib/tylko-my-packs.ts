import type { TmOption, TmQuestion } from "./tylko-my";

/** Paczki pytań Tylko My. Klucze muszą zgadzać się z app_private.tm_room_config. */
export const TM_PACKS = [
  { key: "klasyczna", label: "Klasyczna", emoji: "💞", hint: "codzienność, nawyki i plany" },
  { key: "walentynki", label: "Walentynki", emoji: "💘", hint: "randki, początki i czułe drobiazgi" },
] as const;

export type TmPackKey = (typeof TM_PACKS)[number]["key"];

export function cleanTmPack(value: unknown): TmPackKey {
  return TM_PACKS.find((pack) => pack.key === String(value ?? "").trim())?.key ?? "klasyczna";
}

type Options = [string, string, string, string];
const options = (labels: Options): TmOption[] => labels.map((label, index) => ({ value: `o${index + 1}`, label }));

const sync = (id: string, prompt: string, labels: Options): TmQuestion => ({
  id: `val-${id}`, round: 1, roundLabel: "NA TEJ SAMEJ FALI", eyebrow: "Wspólny wybór", type: "sync", prompt, options: options(labels), points: 1,
});
const predict = (id: string, subject: "A" | "B", prompt: string, labels: Options): TmQuestion => ({
  id: `val-${id}`, round: 2, roundLabel: "CZYTAM CI W MYŚLACH", eyebrow: "Przewidź odpowiedź", type: "predict", prompt, subject, options: options(labels), points: 2,
});
const who = (id: string, prompt: string): TmQuestion => ({
  id: `val-${id}`, round: 3, roundLabel: "KTO Z NAS?", eyebrow: "Jedno pytanie, 2 perspektywy", type: "who", prompt, points: 1,
});
const final = (id: string, prompt: string, labels: Options): TmQuestion => ({
  id: `val-${id}`, round: 4, roundLabel: "TELEPATIA", eyebrow: "Finał za 3 punkty", type: "final", prompt, options: options(labels), points: 3,
});

export const VALENTINE_POOLS = {
  round1: [
    sync("evening", "Walentynki, godzina 19:00. Gdzie najchętniej jesteście?", ["Na kanapie pod kocem", "W restauracji", "Na spacerze po mieście", "W kinie"]),
    sync("dinner", "Gotujecie razem walentynkową kolację. Co ląduje na stole?", ["Makaron", "Domowa pizza", "Sushi", "Naleśniki, bo kto nam zabroni"]),
    sync("gift", "Jaki prezent cieszy najbardziej?", ["Coś zrobionego własnoręcznie", "Wspólny wyjazd", "Coś praktycznego", "Coś słodkiego"]),
    sync("film", "Wieczór filmowy we dwoje. Co włączacie?", ["Komedię romantyczną", "Horror, żeby się przytulić", "Serial, który już znamy", "Film akcji"]),
    sync("dessert", "Został jeden deser na dwoje. Co robicie?", ["Dzielimy na pół", "Bierze szybsza osoba", "Zamawiamy drugi", "Gramy o niego"]),
    sync("song", "Jaka piosenka pasuje do Waszej wspólnej jazdy autem?", ["Ballada o miłości", "Hit z dzieciństwa", "Disco, i to głośno", "Cokolwiek, byle znać refren"]),
    sync("letter", "Kartka walentynkowa powinna być przede wszystkim…", ["Zabawna", "Wzruszająca", "Własnoręcznie zrobiona", "Dołączona do czekolady"]),
  ],
  round2A: [
    predict("flowers-a", "A", "Dostajesz niespodziewanie kwiaty. Co mówisz najpierw?", ["„Dziękuję, są piękne!”", "„A co się stało?”", "„Gdzie mamy wazon?”", "Nic, bo odbiera mi mowę"]),
    predict("compliment-a", "A", "Który komplement ucieszy Cię najbardziej?", ["O wyglądzie", "O poczuciu humoru", "O tym, co potrafię", "O tym, jaki mam charakter"]),
    predict("firstmsg-a", "A", "Jak najłatwiej zacząć rozmowę z kimś, kto Ci się podoba?", ["Żartem", "Pytaniem o coś zwykłego", "Memem", "Czekam, aż zacznie druga strona"]),
    predict("surprise-a", "A", "Ktoś planuje dla Ciebie randkę niespodziankę. Co czujesz?", ["Czystą radość", "Ciekawość i pytam o szczegóły", "Lekki stres, w co się ubrać", "Wolę jednak znać plan"]),
  ],
  round2B: [
    predict("sorry-b", "B", "Po drobnej sprzeczce co najszybciej poprawia Ci humor?", ["Przytulenie", "Żart", "Coś dobrego do jedzenia", "Chwila spokoju"]),
    predict("dateprep-b", "B", "Ile czasu zajmuje Ci wyszykowanie się na randkę?", ["Kwadrans i gotowe", "Około pół godziny", "Dobra godzina", "Mówię, że 5 minut, a wychodzi różnie"]),
    predict("romance-b", "B", "Co jest dla Ciebie najbardziej romantyczne?", ["Wspólne śniadanie", "Wieczór przy świecach", "Długi spacer za rękę", "Herbata zrobiona bez proszenia"]),
    predict("photo-b", "B", "Ktoś robi Wam wspólne zdjęcie. Jak się ustawiasz?", ["Uśmiech i gotowe", "Głupia mina", "Proszę o jeszcze pięć ujęć", "Chowam się za drugą osobą"]),
  ],
  round3: [
    who("remember", "Kto lepiej pamięta ważne daty?"),
    who("first-step", "Kto pierwszy odezwał się na początku znajomości?"),
    who("blanket", "Kto zabiera więcej kołdry albo koca?"),
    who("cry", "Kto szybciej wzrusza się na filmach?"),
    who("gift-hide", "Kto gorzej ukrywa, że kupił prezent?"),
    who("sweet", "Kto zje więcej czekoladek z jednego pudełka?"),
  ],
  round4: [
    final("trip", "Wygrywacie weekend dla dwojga. Dokąd jedziecie?", ["Paryż", "Domek w górach", "Nad morze zimą", "Gdziekolwiek, byle z dobrym śniadaniem"]),
    final("movie-title", "Ktoś kręci film o Was. Jaki to gatunek?", ["Komedia romantyczna", "Kino przygodowe", "Komedia pomyłek", "Dokument o jedzeniu"]),
    final("superpower", "Jaką wspólną supermoc wybieracie?", ["Czytanie w myślach", "Teleportację", "Zatrzymywanie czasu", "Posiłki, które robią się same"]),
    final("anniversary", "Jak świętujecie okrągłą rocznicę?", ["Wielką imprezą", "Podróżą", "Kolacją we dwoje", "Zupełnie zwykłym, dobrym dniem"]),
    final("one-word", "Jedno słowo najlepiej opisuje Was razem. Które?", ["Śmiech", "Spokój", "Przygoda", "Chaos"]),
  ],
};
