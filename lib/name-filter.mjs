// Filtr wulgaryzmów i obraźliwych słów w nazwach graczy i opisach profili.
// Ta sama lista działa w bazie (funkcja zagraj_text_clean) – zmieniając ją tutaj, zmień też SQL.
const ROOTS = /(kurw|kurew|chuj|huj|pierdol|pierdal|jeb|pizd|cipa|cipk|cipe|cipsk|kutas|fiut|dziwk|skurw|cwel|ciota|pedal|sukinsyn|fuck|fuk|shit|bitch|cunt|nigg|whore|porn|hitler)/;

export function normalizeForFilter(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/[@]/g, "a").replace(/[$5]/g, "s")
    .replace(/[^a-z]/g, "")
    .replace(/(.)\1+/g, "$1");
}

/** true, gdy tekst nie zawiera wulgaryzmów (puste też przechodzi). */
export function isTextClean(value) {
  return !ROOTS.test(normalizeForFilter(value));
}

export const NAME_NOT_ALLOWED = "Ta nazwa zawiera niedozwolone słowo. Wybierz inną.";
