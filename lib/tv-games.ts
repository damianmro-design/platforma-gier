import { APARTAMENT_214_RULES, OSTATNI_KURS_RULES } from "@/lib/akta-nocy-rules";

// Gry, które mają sens na telewizorze. Kafelek zakłada pokój od razu z właściwymi ustawieniami.
// Zasady do przeczytania na głos przed grą: krótkie zdania, bez żargonu.
export type TvRules = { steps: string[]; win: string };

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
    "Na początku każdy odpowiada na telefonie na 6 krótkich pytań. Nie pokazujcie sobie ekranów.",
    "Potem dwie drużyny zgadują, które odpowiedzi są najpopularniejsze.",
    "W niektórych rundach zgadujecie, co odpowiedzieli ludzie z tego pokoju.",
    "Gramy 7 rund i finał. Ostatnie pytanie finału liczy się potrójnie.",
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
  players: string;
  phones: string;
  color: string;
  ink: string;
  minPlayers: number;
  rules: TvRules;
  aktaCase?: "apartament-214" | "ostatni-kurs";
};

export const TV_GAMES: TvGame[] = [
  { key: "zakrecone-haslo", slug: "zakrecone-haslo", title: "Zakręcone Hasło", players: "3–12 osób", phones: "Wystarczy jeden telefon", color: "#ffd23f", ink: "#170b36", minPlayers: 3, rules: ZH_TV_RULES },
  { key: "co-wy-na-to", slug: "co-ludzie-powiedza", title: "Co Wy na to?", players: "4–14 osób i prowadzący", phones: "Każdy z telefonem", color: "#ff8a1f", ink: "#170b36", minPlayers: 4, rules: CLP_RULES },
  { key: "pod-przykrywka", slug: "pod-przykrywka", title: "Pod Przykrywką", players: "6–14 osób i prowadzący", phones: "Każdy z telefonem", color: "#22c3e6", ink: "#170b36", minPlayers: 6, rules: PP_RULES },
  { key: "apartament-214", slug: "akta-nocy", title: "Akta Nocy: Apartament 214", players: "5–12 osób i prowadzący", phones: "Każdy z telefonem", color: "#b3122f", ink: "#ffffff", minPlayers: 5, rules: APARTAMENT_214_RULES, aktaCase: "apartament-214" },
  { key: "ostatni-kurs", slug: "akta-nocy", title: "Akta Nocy: Ostatni Kurs", players: "5–12 osób i prowadzący", phones: "Każdy z telefonem", color: "#6a3be0", ink: "#ffffff", minPlayers: 5, rules: OSTATNI_KURS_RULES, aktaCase: "ostatni-kurs" },
];

export function findTvGame(slug: string, aktaCase?: string | null) {
  return TV_GAMES.find((game) => game.slug === slug && (!game.aktaCase || game.aktaCase === aktaCase)) ?? null;
}
