export const CHARADES = [
  "Wujek na weselu", "Szukanie okularów, które masz na nosie", "Kot na klawiaturze", "Pierwszy raz na łyżwach",
  "Kolejka do lekarza", "Składanie mebli bez instrukcji", "Karp w wannie", "Budzik w poniedziałek", "Otwieranie szampana",
  "Paragon grozy", "Zdjęcie do dowodu", "Parkowanie na zakładkę", "Rozmowa z tłumaczem przez telefon", "Komar o trzeciej w nocy",
  "Ostatni kawałek pizzy", "Zoom bez włączonego mikrofonu", "Pilot między poduszkami", "Taniec, gdy nikt nie patrzy",
  "Ubieranie dziecka na sanki", "Selfie z kijkiem", "Kąpiel psa", "Kontrola biletów", "Grzybobranie", "Turysta z mapą",
];

const BINGO = [
  "Ktoś gubi telefon", "Grupowe selfie", "„Jeszcze jedna runda”", "Taniec na skarpetkach", "Zimna pizza", "Spór o muzykę",
  "Ktoś zasypia", "Ktoś śpiewa refren", "Rozlany napój", "„A pamiętacie, jak…”", "Kot lub pies w centrum uwagi", "Brak ładowarki",
  "Ktoś tłumaczy zasady", "Impreza w kuchni", "Wspólny toast", "„Tylko na chwilę”",
];
const BINGO_NEW_YEAR = ["Toast za szybko", "Noworoczne plany", "Życzenia od cioci", "Fajerwerki przed czasem", "Odliczanie od złej liczby", "Brokat w dziwnym miejscu"];

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function parseNames(value) {
  return value.split(/[,\n]/).map((name) => name.trim()).filter(Boolean);
}

export function splitTeams(names) {
  return [names.filter((_, i) => i % 2 === 0), names.filter((_, i) => i % 2 === 1)];
}

export function bingoItems(newYear) {
  return newYear ? [...BINGO_NEW_YEAR, ...BINGO] : BINGO;
}

export function bingoBoards(newYear, count = 4, random = Math.random) {
  return Array.from({ length: count }, () => shuffle(bingoItems(newYear), random).slice(0, 9));
}

export function isNewYearSeason(date) {
  const [month, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", month: "2-digit", day: "2-digit" }).format(date).split("-").map(Number);
  return month === 12 || (month === 1 && day === 1);
}
