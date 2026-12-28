import { APARTAMENT_214_RULES, OSTATNI_KURS_RULES } from "@/lib/akta-nocy-rules";

// Gry, które mają sens na telewizorze. Kafelek zakłada pokój od razu z właściwymi ustawieniami.
// Zasady do przeczytania na głos przed grą: krótkie zdania, bez żargonu.
export type TvRules = { steps: string[]; win: string };

// Dotyczy tylko gry z jednym telefonem, więc wspólny ekran dodaje to zdanie osobno.
export const ZH_ONE_PHONE_RULE = "W swojej kolejce mówisz literę albo hasło na głos. Prowadzący wpisuje je na telefonie.";

export const ZH_TV_RULES: TvRules = {
  steps: [
    "Zakręć kołem i podaj spółgłoskę. Za każde jej miejsce w haśle dostajesz tyle punktów, ile wypadło na kole.",
    "Litera jest w haśle? Grasz dalej. Nie ma jej? Teraz gra następna osoba.",
    "Samogłoskę kupujesz za 200 punktów zdobytych w tej rundzie.",
    "Znasz hasło? Podaj je w swojej kolejce. Dobre daje 1000 punktów, złe oddaje kolejkę.",
    "Bankrut zabiera punkty z tej rundy. Pas oddaje kolejkę.",
  ],
  win: "Gramy 6 haseł. Wygrywa osoba, która zbierze najwięcej punktów.",
};

const CLP_RULES: TvRules = {
  steps: [
    "Na początku każdy odpowiada na telefonie na kilka krótkich pytań. Nie pokazujcie sobie ekranów.",
    "Potem dwie drużyny zgadują, które odpowiedzi są najpopularniejsze.",
    "W niektórych rundach zgadujecie, co odpowiedzieli ludzie z tego pokoju.",
    "Gramy kilka rund i finał. Ostatnie pytanie finału liczy się potrójnie.",
  ],
  win: "Wygrywa drużyna, która ma więcej punktów na koniec finału.",
};

const PP_RULES: TvRules = {
  steps: [
    "Jedna osoba jest Oszustem. Swoją rolę widzisz tylko na swoim telefonie. Nikomu jej nie pokazuj.",
    "Jest 5 misji. W każdej wszyscy oprócz Oszusta znają tajne hasło.",
    "Wszyscy odpowiadają na to samo pytanie. Nie zdradź hasła wprost, bo Oszust je pozna.",
    "Czytacie odpowiedzi, rozmawiacie i wskazujecie, kto tylko udaje, że zna hasło.",
  ],
  win: "Po 5 misjach głosujecie. Grupa wygrywa, gdy Oszust dostanie najwięcej głosów. Przy remisie albo pomyłce wygrywa Oszust.",
};

export type TvGame = {
  key: string;
  slug: string;
  title: string;
  sentence: string;
  badge: string;
  art: string;
  minPlayers: number;
  rules: TvRules;
  aktaCase?: "apartament-214" | "ostatni-kurs";
};

export const TV_GAMES: TvGame[] = [
  { key: "zakrecone-haslo", slug: "zakrecone-haslo", title: "Zakręcone Hasło", sentence: "Kręcicie kołem i odgadujecie hasła.", badge: "3–12 osób, jeden telefon", art: "/tv/zakrecone-haslo.webp", minPlayers: 3, rules: ZH_TV_RULES },
  { key: "co-wy-na-to", slug: "co-ludzie-powiedza", title: "Co Wy na to?", sentence: "Drużyny zgadują typowe odpowiedzi.", badge: "4–14 osób i prowadzący, każdy z telefonem", art: "/tv/co-wy-na-to.webp", minPlayers: 4, rules: CLP_RULES },
  { key: "pod-przykrywka", slug: "pod-przykrywka", title: "Pod Przykrywką", sentence: "Szukacie osoby, która tylko udaje, że zna tajne hasło.", badge: "6–14 osób i prowadzący, każdy z telefonem", art: "/tv/pod-przykrywka.webp", minPlayers: 6, rules: PP_RULES },
  { key: "apartament-214", slug: "akta-nocy", title: "Apartament 214", sentence: "Każdy ma sekret, ale tylko jedna osoba jest sprawcą.", badge: "5–12 osób i prowadzący, każdy z telefonem", art: "/tv/akta-nocy-001.webp", minPlayers: 5, rules: APARTAMENT_214_RULES, aktaCase: "apartament-214" },
  { key: "ostatni-kurs", slug: "akta-nocy", title: "Ostatni Kurs", sentence: "Pasażer znika z nocnego pociągu między stacjami.", badge: "5–12 osób i prowadzący, każdy z telefonem", art: "/tv/akta-nocy-002.webp", minPlayers: 5, rules: OSTATNI_KURS_RULES, aktaCase: "ostatni-kurs" },
];

// Gry z własnych adresów. Kafelek jest linkiem, bo tam powstaje pokój.
export const TV_LINKS = [
  { href: "https://zasieg.zagraj.fun/?view=screen&tv=1", title: "Zasięg", sentence: "Pojedynki na wiedzę o pola na mapie.", badge: "2–20 osób, jeden telefon", art: "/game-art/zasieg.svg" },
  { href: "https://polowanienamilionera.pl", title: "Polowanie na Milionera", sentence: "Kto z Was ukrywa milion?", badge: "6–14 osób, każdy z telefonem", art: "/tv/polowanie-na-milionera.webp" },
] as const;

export function findTvGame(slug: string, aktaCase?: string | null) {
  return TV_GAMES.find((game) => game.slug === slug && (!game.aktaCase || game.aktaCase === aktaCase)) ?? null;
}
